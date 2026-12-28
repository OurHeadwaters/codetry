import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { JSDOM } from 'jsdom';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
process.env.PORT ??= '4177';
process.env.BASE_PATH ??= '/';

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  url: 'http://localhost/settings',
});
globalThis.window = dom.window;
globalThis.document = dom.window.document;
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: dom.window.navigator });
globalThis.HTMLElement = dom.window.HTMLElement;
globalThis.Node = dom.window.Node;
globalThis.Event = dom.window.Event;
globalThis.location = dom.window.location;
globalThis.history = dom.window.history;
globalThis.addEventListener = dom.window.addEventListener.bind(dom.window);
globalThis.removeEventListener = dom.window.removeEventListener.bind(dom.window);
globalThis.dispatchEvent = dom.window.dispatchEvent.bind(dom.window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
dom.window.indexedDB = globalThis.indexedDB;

Object.defineProperty(dom.window.navigator, 'storage', {
  configurable: true,
  value: { estimate: async () => ({ usage: 512, quota: 4096 }) },
});

const { createServer } = await import('vite');
const vite = await createServer({
  configFile: path.join(packageRoot, 'vite.config.ts'),
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
});
const { default: App } = await vite.ssrLoadModule('/src/App.tsx');
const { repository } = await vite.ssrLoadModule('/src/lib/repository.ts');
const { contentRepository, newSongProject } = await vite.ssrLoadModule('/src/lib/content-repository.ts');
const { readBackupArchive } = await vite.ssrLoadModule('/src/lib/backup-archive.ts');
const React = await import('react');
const { createRoot } = await import('react-dom/client');

after(async () => {
  await repository.clear();
  await contentRepository.clear();
  await vite.close();
  dom.window.close();
});

async function waitFor(predicate, description) {
  const deadline = Date.now() + 4000;
  while (Date.now() < deadline) {
    let matched = false;
    await React.act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
      matched = predicate();
    });
    if (matched) return;
  }
  assert.fail(`Timed out waiting for ${description}`);
}

async function click(element) {
  assert.ok(element, 'the expected interactive control is present');
  await React.act(async () => element.click());
}

test('Settings supports selected-media backups with album/archived selection, provenance opt-in, and labeled restore previews while keeping full-library default', async () => {
  await repository.clear();
  await contentRepository.clear();

  const now = '2026-11-10T12:00:00.000Z';
  await repository.saveReference({
    id: 'ref-review',
    title: 'Reviewed Source Note',
    content: 'Kept in every backup.',
    tags: [],
    sourceFilename: 'note.md',
    createdAt: now,
    updatedAt: now,
    material: {
      kind: 'accepted',
      sourceIds: ['origin-1'],
      review: { reviewer: 'Editor', reviewedAt: now },
      acceptedText: 'Kept in every backup.',
    },
  });

  const archivedOriginal = newSongProject();
  Object.assign(archivedOriginal, {
    id: 'archived-origin',
    title: 'Archived Voice Memo',
    album: 'Field Notes',
    archived: true,
    audioName: 'memo.mp3',
    audio: new Blob([new Uint8Array(1024).fill(7)], { type: 'audio/mpeg' }),
  });

  const desertMix = newSongProject();
  Object.assign(desertMix, {
    id: 'desert-mix',
    title: 'Desert Song Mix',
    album: 'Desert Album',
    archived: false,
    audioName: 'desert-mix.mp3',
    audio: new Blob([new Uint8Array(2048).fill(9)], { type: 'audio/mpeg' }),
    mixLayerBaseId: archivedOriginal.id,
    mixLayerBaseTitle: archivedOriginal.title,
    mixLayerSourceIds: [archivedOriginal.id],
    mixLayerSourceTitles: [archivedOriginal.title],
    mixLayerStartSeconds: [0],
    mixLayerVolumes: [0.9],
  });

  const excludedSong = newSongProject();
  Object.assign(excludedSong, {
    id: 'excluded-song',
    title: 'Unselected Heavy Track',
    album: 'Ocean Album',
    archived: false,
    audioName: 'ocean.mp3',
    audio: new Blob([new Uint8Array(4096).fill(11)], { type: 'audio/mpeg' }),
  });

  await contentRepository.saveSongs([archivedOriginal, desertMix, excludedSong]);

  const capturedBlobs = [];
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  URL.createObjectURL = (blob) => {
    capturedBlobs.push(blob);
    return `blob:mock-${capturedBlobs.length}`;
  };
  URL.revokeObjectURL = () => {};

  history.replaceState(null, '', '/settings');
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);

  try {
    await React.act(async () => root.render(React.createElement(App)));
    await waitFor(
      () => rootElement.querySelector('[data-testid="radio-backup-scope-full"]'),
      'the Settings backup scope selector',
    );

    const fullRadio = rootElement.querySelector('[data-testid="radio-backup-scope-full"]');
    const selectedRadio = rootElement.querySelector('[data-testid="radio-backup-scope-selected"]');
    const exportButton = rootElement.querySelector('[data-testid="button-export-backup"]');
    assert.equal(fullRadio.checked, true, 'full-library backup is the default');
    assert.ok(exportButton.textContent.includes('Download backup archive'));

    // Switch to selected albums & tracks
    await click(selectedRadio);
    await waitFor(
      () => rootElement.querySelector('[data-testid="backup-group-archived"]'),
      'the album and archived track selector groups',
    );
    assert.ok(rootElement.querySelector('[data-testid="backup-group-album:desert album"]'), 'Desert Album group is listed');
    assert.ok(rootElement.querySelector('[data-testid="backup-group-album:ocean album"]'), 'Ocean Album group is listed');
    assert.ok(rootElement.querySelector('[data-testid="backup-group-archived"]'), 'Archived tracks are included in the selector');

    // Select Desert Album (containing the derived mix)
    await click(rootElement.querySelector('[data-testid="checkbox-backup-group-album:desert album"]'));
    await waitFor(
      () => rootElement.querySelector('[data-testid="panel-referenced-originals"]'),
      'the referenced originals provenance offer',
    );
    const summaryBefore = rootElement.querySelector('[data-testid="panel-backup-selection-summary"]').textContent;
    assert.ok(summaryBefore.includes('Selected-media backup'), 'pre-export summary is clearly labeled');
    assert.ok(summaryBefore.includes('1 of 3 tracks'), 'shows selected track count');
    assert.ok(summaryBefore.includes('2 tracks omitted'), 'shows excluded track count');

    // Opt in to include referenced original tracks
    await click(rootElement.querySelector('[data-testid="checkbox-include-referenced-originals"]'));
    await waitFor(
      () => rootElement.querySelector('[data-testid="text-backup-included-summary"]').textContent.includes('2 of 3 tracks'),
      'referenced original inclusion in summary',
    );
    assert.ok(
      rootElement.querySelector('[data-testid="text-backup-excluded-summary"]').textContent.includes('1 track omitted'),
      'updates excluded count after including referenced original',
    );
    assert.ok(
      rootElement.querySelector('[data-testid="backup-group-archived"]').textContent.includes('Included as mix source'),
      'marks the archived original as included as a mix source',
    );

    // Export the selected-media backup
    await click(rootElement.querySelector('[data-testid="button-export-backup"]'));
    await waitFor(
      () => rootElement.querySelector('[data-testid="link-download-backup"]'),
      'the selected-media download link',
    );
    const downloadLink = rootElement.querySelector('[data-testid="link-download-backup"]');
    assert.ok(downloadLink.getAttribute('download').startsWith('aquifer-selected-media-backup-'), 'filename labels selected-media backup');
    assert.ok(downloadLink.textContent.includes('Save selected-media backup'));
    assert.equal(capturedBlobs.length, 1);

    const selectedArchive = capturedBlobs[0];
    const selectedPreview = await readBackupArchive(selectedArchive);
    assert.equal(selectedPreview.summary.mediaSelection?.scope, 'selected-media');
    assert.equal(selectedPreview.summary.mediaSelection?.includedTrackCount, 2);
    assert.equal(selectedPreview.summary.mediaSelection?.excludedTrackCount, 1);
    assert.equal(selectedPreview.summary.referenceCount, 1);

    // Verify excluded track in local library was not modified
    const localAfterExport = (await contentRepository.load()).songs.find((song) => song.id === excludedSong.id);
    assert.equal(localAfterExport?.title, 'Unselected Heavy Track');
    assert.equal(localAfterExport?.audio?.size, 4096);

    // Preview the selected-media backup in BackupRestore and verify it is labeled clearly
    const fileInput = rootElement.querySelector('[data-testid="input-backup-file"]');
    const archiveFile = new File([selectedArchive], 'aquifer-selected-media-backup-2026-12-16.zip', {
      type: 'application/zip',
    });
    Object.defineProperty(fileInput, 'files', { configurable: true, value: [archiveFile] });
    await React.act(async () => {
      fileInput.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
    });
    await waitFor(
      () => rootElement.querySelector('[data-testid="badge-selected-media-backup"]'),
      'the selected-media backup badge in the restore preview',
    );
    const noticeText = rootElement.querySelector('[data-testid="text-backup-selection-notice"]').textContent;
    assert.ok(noticeText.includes('2 of 3 library tracks'), 'restore preview shows included and total counts');
    assert.ok(noticeText.includes('1 excluded at export'), 'restore preview shows excluded count');
    assert.ok(noticeText.includes('Only the selected tracks are included'), 'restore preview states only selected tracks are included');

    // Switch back to Full library and confirm full-library export still works as before
    await click(fullRadio);
    await click(rootElement.querySelector('[data-testid="button-export-backup"]'));
    await waitFor(
      () => capturedBlobs.length === 2 && rootElement.querySelector('[data-testid="link-download-backup"]'),
      'the full-library backup download link',
    );
    const fullLink = rootElement.querySelector('[data-testid="link-download-backup"]');
    assert.ok(fullLink.getAttribute('download').startsWith('aquifer-backup-'), 'full-library backup keeps its standard filename');
    const fullPreview = await readBackupArchive(capturedBlobs[1]);
    assert.equal(fullPreview.summary.mediaSelection, undefined, 'full-library backup is not labeled as selected-media');
    assert.equal(fullPreview.decodedSongs.length, 3, 'full-library backup includes every track');
  } finally {
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    await React.act(async () => root.unmount());
  }
});
