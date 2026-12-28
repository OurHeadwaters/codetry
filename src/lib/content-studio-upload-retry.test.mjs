import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { test, after, afterEach } from 'node:test';
import { JSDOM } from 'jsdom';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
process.env.PORT ??= '4175';
process.env.BASE_PATH ??= '/';

const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  url: 'http://localhost/',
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
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
dom.window.indexedDB = globalThis.indexedDB;

const { createServer } = await import('vite');
// Content Studio unit tests exercise explicit uploads without bundled default-song seeding.
process.env.VITE_PUBLIC_MIXER_MODE = '0';
const vite = await createServer({
  configFile: path.join(packageRoot, 'vite.config.ts'),
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
});
const { default: ContentStudio } = await vite.ssrLoadModule('/src/pages/content-studio.tsx');
const { contentRepository, LOCAL_STORAGE_QUOTA_ERROR_MESSAGE, newSongProject, sortSongsByMediaSize } = await vite.ssrLoadModule('/src/lib/content-repository.ts');
const { createVideoMontageMp4, calculateCoverVideoBitrate, findVideoSceneCuts } = await vite.ssrLoadModule('/src/lib/audio-mixer.ts');
const { clearFailedMediaUploads, getFailedMediaUploads, loadFailedMediaUploads } = await vite.ssrLoadModule('/src/lib/failed-media-uploads.ts');
const React = await import('react');
const { createRoot } = await import('react-dom/client');

afterEach(async () => clearFailedMediaUploads());

after(async () => {
  await contentRepository.clear();
  await vite.close();
  dom.window.close();
});

function makeExistingSong({ audio, video }) {
  const song = newSongProject();
  song.title = 'Existing library track';
  song.audio = audio ? new Blob(['original mp3'], { type: 'audio/mpeg' }) : null;
  song.audioName = audio ? 'original.mp3' : '';
  song.video = video ? new Blob(['original mp4'], { type: 'video/mp4' }) : null;
  song.videoName = video ? 'original.mp4' : '';
  return song;
}

async function waitFor(predicate, description) {
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    let matched = false;
    await React.act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10));
      matched = await predicate();
    });
    if (matched) return;
  }
  assert.fail(`Timed out waiting for ${description}`);
}

async function expectFailedUploadRetry({ filename, type, slot, originalFilename }) {
  await contentRepository.clear();
  const original = makeExistingSong({ audio: slot === 'audio', video: slot === 'video' });
  await contentRepository.saveSong(original);
  const before = await contentRepository.load();

  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const notifications = [];
  const originalPut = IDBObjectStore.prototype.put;
  let failuresRemaining = 0;
  let putPatched = false;

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: message => notifications.push(message),
      }));
    });
    await waitFor(() => rootElement.textContent.includes('Existing library track'), 'the existing library item');

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput, 'media file picker is rendered');
    const selectedFile = new File(['replacement media'], filename, { type });
    let selectedFiles = [selectedFile];
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => selectedFiles });

    failuresRemaining = 2;
    IDBObjectStore.prototype.put = function (...args) {
      const request = originalPut.apply(this, args);
      if (this.name === 'songs' && failuresRemaining > 0) {
        failuresRemaining -= 1;
        request.addEventListener('success', () => this.transaction.abort(), { once: true });
      }
      return request;
    };
    putPatched = true;

    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    selectedFiles = [];
    const failedUpload = () => rootElement.querySelector('[data-testid="failed-media-uploads"]');
    await waitFor(
      () => failedUpload()?.textContent.includes(filename)
        && [...failedUpload().querySelectorAll('button')].some(button => button.textContent === 'Retry upload'),
      `the failed ${filename} upload and retry action`,
    );
    assert.equal(fileInput.value, '', 'the file picker is cleared after the first selection');

    const unchanged = await contentRepository.load();
    assert.equal(unchanged.songs.length, before.songs.length, 'failed save does not add a library record');
    const stillSaved = unchanged.songs.find(song => song.id === original.id);
    assert.ok(stillSaved, 'failed save keeps the existing library record');
    assert.equal(stillSaved[`${slot}Name`], originalFilename);
    assert.equal(await stillSaved[slot].text(), `original ${slot === 'audio' ? 'mp3' : 'mp4'}`);

    const retryButton = [...failedUpload().querySelectorAll('button')]
      .find(button => button.textContent === 'Retry upload');
    assert.ok(retryButton, 'retry button is available');
    await React.act(async () => {
      retryButton.click();
    });

    await waitFor(
      () => failedUpload()?.textContent.includes(filename)
        && [...failedUpload().querySelectorAll('button')].some(button => button.textContent === 'Retry upload'),
      `the failed retry for ${filename} to remain available`,
    );
    assert.equal(failuresRemaining, 0, 'the initial save and first retry were both forced to fail');
    const unchangedAfterRetryFailure = await contentRepository.load();
    assert.equal(
      unchangedAfterRetryFailure.songs.length,
      before.songs.length,
      'a second failed save does not add a library record',
    );
    const existingAfterRetryFailure = unchangedAfterRetryFailure.songs.find(song => song.id === original.id);
    assert.ok(existingAfterRetryFailure, 'a second failed save keeps the existing library record');
    assert.equal(existingAfterRetryFailure[`${slot}Name`], originalFilename);
    assert.equal(
      await existingAfterRetryFailure[slot].text(),
      `original ${slot === 'audio' ? 'mp3' : 'mp4'}`,
      'a second failed save does not replace existing media',
    );

    const secondRetryButton = [...failedUpload().querySelectorAll('button')]
      .find(button => button.textContent === 'Retry upload');
    assert.ok(secondRetryButton, 'the same upload remains retryable after another save failure');
    await React.act(async () => {
      secondRetryButton.click();
    });

    await waitFor(
      async () => {
        const loaded = await contentRepository.load();
        return loaded.songs.length === before.songs.length + 1
          && loaded.songs.some(song => song[`${slot}Name`] === filename);
      },
      `the retried ${filename} upload to be saved`,
    );
    await waitFor(() => !rootElement.querySelector('[data-testid="failed-media-uploads"]'), 'the retry notice to clear');
    assert.equal(fileInput.value, '', 'retry does not reopen or require the file picker');
    assert.equal(failuresRemaining, 0, 'both simulated storage failures were used');

    const after = await contentRepository.load();
    const existingAfterRetry = after.songs.find(song => song.id === original.id);
    assert.equal(existingAfterRetry?.title, original.title);
    assert.equal(existingAfterRetry?.[`${slot}Name`], originalFilename);
    assert.equal(await existingAfterRetry?.[slot].text(), `original ${slot === 'audio' ? 'mp3' : 'mp4'}`);
    assert.ok(notifications.length > 0, 'the failed save is reported to the user');
  } finally {
    if (putPatched) IDBObjectStore.prototype.put = originalPut;
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
}

test('Content Studio retries a failed MP3 save using its original file selection', async () => {
  await expectFailedUploadRetry({
    filename: 'replacement.mp3',
    type: 'audio/mpeg',
    slot: 'audio',
    originalFilename: 'original.mp3',
  });
});

test('Content Studio retries a failed MP4 save using its original file selection', async () => {
  await expectFailedUploadRetry({
    filename: 'replacement.mp4',
    type: 'video/mp4',
    slot: 'video',
    originalFilename: 'original.mp4',
  });
});

async function expectRetryCannotBeDismissedWhileSaving(saveOutcome) {
  await clearFailedMediaUploads();
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const originalSaveSong = contentRepository.saveSong;
  let patchedSave = false;
  let releaseSave;
  let signalSaveStarted;
  const saveGate = new Promise(resolve => { releaseSave = resolve; });
  const saveStarted = new Promise(resolve => { signalSaveStarted = resolve; });

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput, 'media file picker is rendered');
    const filename = `pending-retry-${saveOutcome}.mp3`;
    Object.defineProperty(fileInput, 'files', {
      configurable: true,
      get: () => [new File(['retry media'], filename, { type: 'audio/mpeg' })],
    });

    contentRepository.saveSong = async () => {
      throw new Error('Simulated initial save failure');
    };
    patchedSave = true;
    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });

    const retryRow = () => rootElement.querySelector('[data-testid^="failed-media-upload-"]');
    await waitFor(
      () => retryRow()?.querySelector('[data-testid^="button-retry-media-"]')?.textContent === 'Retry upload',
      'the initial upload failure',
    );

    contentRepository.saveSong = async song => {
      signalSaveStarted();
      await saveGate;
      if (saveOutcome === 'failure') throw new Error('Simulated retry save failure');
      return originalSaveSong.call(contentRepository, song);
    };

    await React.act(async () => {
      retryRow().querySelector('[data-testid^="button-retry-media-"]').click();
    });
    await saveStarted;

    const dismissButton = () => retryRow()?.querySelector('[data-testid^="button-dismiss-media-"]');
    assert.ok(retryRow()?.textContent.includes(filename), 'the failed upload remains visible while saving');
    assert.equal(
      retryRow().querySelector('[data-testid^="button-retry-media-"]').textContent,
      'Retrying…',
      'the retry is shown as active while the save is pending',
    );
    assert.equal(dismissButton()?.disabled, true, 'dismissal is disabled while the save is pending');
    await React.act(async () => {
      dismissButton().click();
    });
    assert.ok(retryRow()?.textContent.includes(filename), 'clicking dismissal cannot hide the pending upload');

    releaseSave();
    if (saveOutcome === 'success') {
      await waitFor(
        () => !rootElement.querySelector('[data-testid^="failed-media-upload-"]'),
        'the successful retry row to clear',
      );
      const saved = await contentRepository.load();
      assert.ok(saved.songs.some(song => song.audioName === filename), 'the successful retry is saved');
    } else {
      await waitFor(
        () => retryRow()?.querySelector('[data-testid^="button-retry-media-"]')?.textContent === 'Retry upload',
        'the failed retry to become available again',
      );
      assert.ok(retryRow()?.textContent.includes(filename), 'the failed retry remains visible');
      assert.equal(dismissButton()?.disabled, false, 'dismissal is restored after the save fails');
      assert.equal((await contentRepository.load()).songs.length, 0, 'the failed retry does not create a library record');
    }
  } finally {
    if (patchedSave) contentRepository.saveSong = originalSaveSong;
    releaseSave();
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
}

test('Content Studio prevents dismissing a failed upload while its retry save is pending', async () => {
  await expectRetryCannotBeDismissedWhileSaving('success');
  await expectRetryCannotBeDismissedWhileSaving('failure');
});

test('Content Studio keeps unrelated failed uploads manageable during an individual retry', async () => {
  await clearFailedMediaUploads();
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const originalSaveSong = contentRepository.saveSong;
  let patchedSave = false;
  let releaseSave;
  let signalSaveStarted;
  const saveGate = new Promise(resolve => { releaseSave = resolve; });
  const saveStarted = new Promise(resolve => { signalSaveStarted = resolve; });

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    const activeFile = new File(['active retry'], 'active-retry.mp3', { type: 'audio/mpeg' });
    const unrelatedFile = new File(['other retry'], 'unrelated-retry.mp3', { type: 'audio/mpeg' });
    Object.defineProperty(fileInput, 'files', {
      configurable: true,
      get: () => [activeFile, unrelatedFile],
    });

    contentRepository.saveSong = async () => {
      throw new Error('Simulated initial save failure');
    };
    patchedSave = true;
    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });

    const failedRows = () => [...rootElement.querySelectorAll('[data-testid^="failed-media-upload-"]')];
    await waitFor(() => failedRows().length === 2, 'both uploads to appear in the failed list');

    contentRepository.saveSong = async song => {
      signalSaveStarted();
      await saveGate;
      return originalSaveSong.call(contentRepository, song);
    };

    const activeRow = () => failedRows().find(row => row.textContent.includes(activeFile.name));
    const unrelatedRow = () => failedRows().find(row => row.textContent.includes(unrelatedFile.name));
    await React.act(async () => {
      activeRow().querySelector('[data-testid^="button-retry-media-"]').click();
    });
    await saveStarted;

    const activeDismiss = activeRow().querySelector('[data-testid^="button-dismiss-media-"]');
    const unrelatedCheckbox = unrelatedRow().querySelector('[data-testid^="checkbox-select-failed-media-"]');
    const unrelatedDismiss = unrelatedRow().querySelector('[data-testid^="button-dismiss-media-"]');
    assert.equal(activeDismiss.disabled, true, 'the active retry cannot be dismissed while saving');
    assert.equal(unrelatedCheckbox.disabled, false, 'an unrelated failed upload remains selectable');
    assert.equal(unrelatedDismiss.disabled, false, 'an unrelated failed upload remains dismissible');

    await React.act(async () => {
      unrelatedCheckbox.click();
    });
    assert.equal(unrelatedCheckbox.checked, true, 'the unrelated failed upload can be selected during the retry');

    await React.act(async () => {
      unrelatedDismiss.click();
    });
    await waitFor(() => !unrelatedRow(), 'the unrelated failed upload to be dismissed');
    assert.ok(activeRow(), 'the active retry remains in the failed list while saving');
    assert.equal(
      activeRow().querySelector('[data-testid^="button-retry-media-"]').textContent,
      'Retrying…',
      'dismissing another upload does not interrupt the active retry',
    );

    releaseSave();
    await waitFor(() => failedRows().length === 0, 'the active retry to finish successfully');
    const saved = await contentRepository.load();
    assert.ok(saved.songs.some(song => song.audioName === activeFile.name), 'the active upload is saved');
    assert.ok(!saved.songs.some(song => song.audioName === unrelatedFile.name), 'dismissing the other upload does not save it');
  } finally {
    if (patchedSave) contentRepository.saveSong = originalSaveSong;
    releaseSave();
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

async function expectQuotaFailedRetry({ filename, type, slot }) {
  await clearFailedMediaUploads();
  await contentRepository.clear();
  const original = makeExistingSong({ audio: slot === 'audio', video: slot === 'video' });
  await contentRepository.saveSong(original);
  const before = await contentRepository.load();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const originalPut = IDBObjectStore.prototype.put;
  const originalSaveSong = contentRepository.saveSong;
  const notifications = [];
  let putPatched = false;
  let savePatched = false;

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: message => notifications.push(message),
      }));
    });
    await waitFor(() => rootElement.textContent.includes('Existing library track'), 'the existing library item');

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput, 'media file picker is rendered');
    Object.defineProperty(fileInput, 'files', {
      configurable: true,
      get: () => [new File(['retry after quota failure'], filename, { type })],
    });

    let failInitialSave = true;
    IDBObjectStore.prototype.put = function (...args) {
      const request = originalPut.apply(this, args);
      if (failInitialSave && this.name === 'songs') {
        failInitialSave = false;
        request.addEventListener('success', () => this.transaction.abort(), { once: true });
      }
      return request;
    };
    putPatched = true;

    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const retryRow = () => rootElement.querySelector('[data-testid^="failed-media-upload-"]');
    await waitFor(() => retryRow()?.querySelector('button')?.textContent === 'Retry upload', 'the first save failure');

    IDBObjectStore.prototype.put = originalPut;
    putPatched = false;
    const quotaError = new DOMException('Simulated browser storage quota failure', 'QuotaExceededError');
    contentRepository.saveSong = async () => { throw quotaError; };
    savePatched = true;

    await React.act(async () => {
      retryRow().querySelector('button').click();
    });
    await waitFor(
      () => notifications.includes(LOCAL_STORAGE_QUOTA_ERROR_MESSAGE)
        && retryRow()?.querySelector('button')?.textContent === 'Retry upload',
      'the storage-specific failure message and retry action',
    );

    assert.equal(retryRow().querySelector('button').disabled, false, 'retry is enabled after the quota failure');
    assert.ok(retryRow().textContent.includes(filename), 'the failed file remains available');
    const after = await contentRepository.load();
    assert.equal(after.songs.length, before.songs.length, 'the failed retry adds no library record');
    const stillSaved = after.songs.find(song => song.id === original.id);
    assert.ok(stillSaved, 'the existing library record remains saved');
    assert.equal(stillSaved.title, original.title);
    const mediaName = `${slot}Name`;
    assert.equal(stillSaved[mediaName], `original.${slot === 'audio' ? 'mp3' : 'mp4'}`);
    assert.equal(
      await stillSaved[slot].text(),
      `original ${slot === 'audio' ? 'mp3' : 'mp4'}`,
      `the existing ${slot} is unchanged`,
    );
  } finally {
    if (putPatched) IDBObjectStore.prototype.put = originalPut;
    if (savePatched) contentRepository.saveSong = originalSaveSong;
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
}

test('Content Studio keeps failed MP3 and MP4 retries available when browser storage is full', async () => {
  await expectQuotaFailedRetry({ filename: 'quota-retry.mp3', type: 'audio/mpeg', slot: 'audio' });
  await expectQuotaFailedRetry({ filename: 'quota-retry.mp4', type: 'video/mp4', slot: 'video' });
});

test('Content Studio saves supported files and skips unsupported files in the same batch', async () => {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const notifications = [];

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: message => notifications.push(message),
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput, 'media file picker is rendered');
    const files = [
      new File(['valid batch audio'], 'batch-track.mp3', { type: 'audio/mpeg' }),
      new File(['not media'], 'notes.txt', { type: 'text/plain' }),
    ];
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => files });

    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });

    await waitFor(
      async () => (await contentRepository.load()).songs.some(song => song.audioName === 'batch-track.mp3'),
      'the valid MP3 from the mixed batch to be saved',
    );
    await waitFor(
      () => notifications.some(message => message === '1 of 2 media items added.'),
      'the batch result to report one added media item',
    );

    const savedSongs = (await contentRepository.load()).songs;
    assert.equal(savedSongs.length, 1, 'the unsupported file does not create a saved record');
    assert.equal(savedSongs[0].audioName, 'batch-track.mp3');
    assert.equal(await savedSongs[0].audio.text(), 'valid batch audio');
    assert.equal(rootElement.querySelector('[data-testid="failed-media-uploads"]'), null,
      'the unsupported file does not create a retry row');
    assert.ok(
      notifications.some(message => message === 'Skipped a file that was not MP3 or MP4.'),
      'the unsupported file is reported as skipped',
    );
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('Content Studio can skip the same unsupported files again without reloading', async () => {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const notifications = [];

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: message => notifications.push(message),
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput, 'media file picker is rendered');
    const files = [
      new File(['plain text'], 'notes.txt', { type: 'text/plain' }),
      new File(['image data'], 'cover.png', { type: 'image/png' }),
    ];
    let selectedFiles = files;
    Object.defineProperty(fileInput, 'files', {
      configurable: true,
      get: () => selectedFiles,
    });

    const selectFiles = async () => {
      await React.act(async () => {
        fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      });
      selectedFiles = [];
      assert.equal(fileInput.value, '', 'the file picker is cleared after the selection');
    };
    const skippedCount = () =>
      notifications.filter(message => message === 'Skipped a file that was not MP3 or MP4.').length;
    const batchResultCount = () =>
      notifications.filter(message => message === '0 of 2 media items added.').length;

    await selectFiles();
    await waitFor(
      () => skippedCount() === 2 && batchResultCount() === 1,
      'both unsupported files from the first selection to be skipped',
    );

    selectedFiles = files;
    await selectFiles();
    await waitFor(
      () => skippedCount() === 4 && batchResultCount() === 2,
      'the same unsupported files to be handled again',
    );

    assert.equal((await contentRepository.load()).songs.length, 0,
      'reselecting unsupported files does not create library records');
    assert.equal(rootElement.querySelector('[data-testid="failed-media-uploads"]'), null,
      'reselecting unsupported files does not create retry entries');
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('Content Studio reports correct totals for multiple supported and skipped files', async () => {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const notifications = [];

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: message => notifications.push(message),
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput, 'media file picker is rendered');
    const files = [
      new File(['first supported audio'], 'first-track.mp3', { type: 'audio/mpeg' }),
      new File(['first supported video'], 'first-video.mp4', { type: 'video/mp4' }),
      new File(['second supported audio'], 'second-track.mp3', { type: 'audio/mpeg' }),
      new File(['second supported video'], 'second-video.mp4', { type: 'video/mp4' }),
      new File(['plain text'], 'notes.txt', { type: 'text/plain' }),
      new File(['image data'], 'cover.png', { type: 'image/png' }),
    ];
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => files });

    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });

    await waitFor(
      async () => (await contentRepository.load()).songs.length === 4,
      'all four supported files to be saved',
    );
    await waitFor(
      () => notifications.includes('4 of 6 media items added.'),
      'the batch result to count only the four supported files',
    );

    const savedSongs = (await contentRepository.load()).songs;
    assert.equal(savedSongs.length, 4, 'the two unsupported files create no saved records');
    const savedMedia = new Map(savedSongs.map(song => [
      song.audioName || song.videoName,
      song.audio ?? song.video,
    ]));
    assert.deepEqual([...savedMedia.keys()].sort(), [
      'first-track.mp3',
      'first-video.mp4',
      'second-track.mp3',
      'second-video.mp4',
    ]);
    assert.equal(await savedMedia.get('first-track.mp3').text(), 'first supported audio');
    assert.equal(await savedMedia.get('first-video.mp4').text(), 'first supported video');
    assert.equal(await savedMedia.get('second-track.mp3').text(), 'second supported audio');
    assert.equal(await savedMedia.get('second-video.mp4').text(), 'second supported video');
    assert.equal(
      notifications.filter(message => message === 'Skipped a file that was not MP3 or MP4.').length,
      2,
      'both unsupported files are reported as skipped',
    );
    assert.equal(rootElement.querySelector('[data-testid="failed-media-uploads"]'), null,
      'unsupported files do not create failed-upload retry rows');
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('Content Studio saves a valid file after skipping an oversized MP4 in the same batch', async () => {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const notifications = [];

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: message => notifications.push(message),
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput, 'media file picker is rendered');
    const oversizedMp4 = new File(['oversized video'], 'too-large.mp4', { type: 'video/mp4' });
    Object.defineProperty(oversizedMp4, 'size', { value: 20_000_001 });
    const validMp3 = new File(['valid audio after oversized video'], 'later-track.mp3', { type: 'audio/mpeg' });
    const files = [oversizedMp4, validMp3];
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => files });

    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });

    await waitFor(
      async () => (await contentRepository.load()).songs.some(song => song.audioName === validMp3.name),
      'the valid file after the oversized MP4 to be saved',
    );
    await waitFor(
      () => notifications.includes('1 of 2 media items added.'),
      'the batch result to count only the valid file',
    );

    const savedSongs = (await contentRepository.load()).songs;
    assert.equal(savedSongs.length, 1, 'the oversized MP4 does not create a saved record');
    assert.equal(savedSongs[0].audioName, validMp3.name);
    assert.equal(await savedSongs[0].audio.text(), 'valid audio after oversized video');
    assert.equal(savedSongs[0].video, null, 'the oversized MP4 is not attached to the saved track');
    assert.equal(rootElement.querySelector('[data-testid="failed-media-uploads"]'), null,
      'the oversized MP4 does not create a retry row');
    assert.ok(
      notifications.includes('Skipped an MP4 at or over 20 MB.'),
      'the oversized MP4 is reported as skipped',
    );
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('Content Studio saves a valid MP4 and skips an unsupported file in the same batch', async () => {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const notifications = [];

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: message => notifications.push(message),
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput, 'media file picker is rendered');
    const files = [
      new File(['valid batch video'], 'batch-track.mp4', { type: 'video/mp4' }),
      new File(['not media'], 'notes.txt', { type: 'text/plain' }),
    ];
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => files });

    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });

    await waitFor(
      async () => (await contentRepository.load()).songs.some(song => song.videoName === 'batch-track.mp4'),
      'the valid MP4 from the mixed batch to be saved',
    );
    await waitFor(
      () => notifications.some(message => message === '1 of 2 media items added.'),
      'the batch result to report one added media item',
    );

    const savedSongs = (await contentRepository.load()).songs;
    assert.equal(savedSongs.length, 1, 'the unsupported file does not create a saved record');
    assert.equal(savedSongs[0].videoName, 'batch-track.mp4');
    assert.equal(await savedSongs[0].video.text(), 'valid batch video');
    assert.equal(rootElement.querySelector('[data-testid="failed-media-uploads"]'), null,
      'the unsupported file does not create a retry row');
    assert.ok(
      notifications.some(message => message === 'Skipped a file that was not MP3 or MP4.'),
      'the unsupported file is reported as skipped',
    );
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('Content Studio leaves the library and retry list unchanged for only unsupported files', async () => {
  await contentRepository.clear();
  const existing = makeExistingSong({ audio: true, video: false });
  existing.title = 'Existing library track';
  await contentRepository.saveSong(existing);
  const before = await contentRepository.load();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const notifications = [];

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: message => notifications.push(message),
      }));
    });
    await waitFor(() => rootElement.textContent.includes(existing.title), 'the existing library item');

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput, 'media file picker is rendered');
    const files = [
      new File(['plain text'], 'notes.txt', { type: 'text/plain' }),
      new File(['image data'], 'cover.png', { type: 'image/png' }),
    ];
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => files });

    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await waitFor(
      () => notifications.filter(message => message === 'Skipped a file that was not MP3 or MP4.').length === files.length,
      'all unsupported files to be reported as skipped',
    );

    const after = await contentRepository.load();
    assert.equal(after.songs.length, before.songs.length, 'unsupported files create no library records');
    assert.equal(after.songs[0].id, existing.id, 'the existing library record remains');
    assert.equal(after.songs[0].title, existing.title, 'the existing library item is unchanged');
    assert.equal(after.songs[0].audioName, existing.audioName, 'the existing media name is unchanged');
    assert.equal(await after.songs[0].audio.text(), 'original mp3', 'the existing media remains unchanged');
    assert.equal(rootElement.querySelector('[data-testid="failed-media-uploads"]'), null,
      'unsupported files do not create failed-upload retry rows');
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('Content Studio skips storage warnings for batches containing only unsupported files', async () => {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const notifications = [];
  let estimateCalls = 0;

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: message => notifications.push(message),
        estimateStorage: async () => {
          estimateCalls += 1;
          return { usage: 100, quota: 100 };
        },
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    const files = [
      new File(['plain text'], 'notes.txt', { type: 'text/plain' }),
      new File(['image data'], 'cover.png', { type: 'image/png' }),
    ];
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => files });

    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });

    await waitFor(
      () => notifications.filter(message => message === 'Skipped a file that was not MP3 or MP4.').length === files.length,
      'both unsupported files to be reported as skipped',
    );

    assert.equal(estimateCalls, 0, 'unsupported files are excluded before checking remaining storage');
    assert.equal(rootElement.querySelector('[data-testid="dialog-upload-storage-warning"]'), null,
      'unsupported files do not trigger a storage warning even when no space remains');
    assert.equal((await contentRepository.load()).songs.length, 0, 'unsupported files create no saved records');
    assert.ok(notifications.includes('0 of 2 media items added.'), 'the batch total includes both skipped files');
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('Content Studio queues a second file selection while the first storage estimate is pending', async () => {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  let resolveFirstEstimate;
  let estimateCalls = 0;
  let selectedFiles = [];

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
        estimateStorage: async () => {
          estimateCalls += 1;
          if (estimateCalls === 1) {
            return new Promise(resolve => { resolveFirstEstimate = resolve; });
          }
          return { usage: 0, quota: 1000 };
        },
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput, 'media file picker is rendered');
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => selectedFiles });
    selectedFiles = [new File(['first selection'], 'first-selection.mp3', { type: 'audio/mpeg' })];
    await React.act(async () => fileInput.dispatchEvent(new Event('change', { bubbles: true })));
    await waitFor(() => typeof resolveFirstEstimate === 'function', 'the first storage estimate to start');

    selectedFiles = [new File(['second selection'], 'second-selection.mp3', { type: 'audio/mpeg' })];
    await React.act(async () => fileInput.dispatchEvent(new Event('change', { bubbles: true })));

    assert.match(
      rootElement.querySelector('[data-testid="status-queued-media-selections"]')?.textContent ?? '',
      /1 additional file is waiting/,
      'the second selection is surfaced while the first estimate is pending',
    );
    assert.equal((await contentRepository.load()).songs.length, 0, 'neither selection saves before the first estimate resolves');

    await React.act(async () => resolveFirstEstimate({ usage: 0, quota: 1000 }));
    await waitFor(
      async () => (await contentRepository.load()).songs.length === 2,
      'both selected files to save after their storage checks',
    );

    const savedSongs = (await contentRepository.load()).songs;
    assert.deepEqual(
      savedSongs.map(song => song.audioName).sort(),
      ['first-selection.mp3', 'second-selection.mp3'],
      'the first and queued second selections both upload',
    );
    assert.equal(estimateCalls, 2, 'each selection receives its own storage estimate');
    assert.equal(rootElement.querySelector('[data-testid="status-queued-media-selections"]'), null,
      'the waiting status clears after the queued file uploads');
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('Content Studio warns when a selected batch is larger than estimated remaining storage', async () => {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
        estimateStorage: async () => ({ usage: 80, quota: 100 }),
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    const files = [
      new File(['123456789012345'], 'first.mp3', { type: 'audio/mpeg' }),
      new File(['123456789012345'], 'second.mp3', { type: 'audio/mpeg' }),
    ];
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => files });

    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await waitFor(
      () => rootElement.querySelector('[data-testid="dialog-upload-storage-warning"]'),
      'the pre-upload storage warning',
    );
    assert.match(
      rootElement.querySelector('[data-testid="dialog-upload-storage-warning"]').textContent,
      /30 B.*20 B/,
      'the warning compares the whole selected batch against estimated remaining capacity',
    );
    assert.equal((await contentRepository.load()).songs.length, 0, 'the upload waits for a user decision');

    await React.act(async () => {
      rootElement.querySelector('[data-testid="button-continue-storage-warning"]').click();
    });
    await waitFor(
      async () => (await contentRepository.load()).songs.length === 2,
      'both files to save after the user chooses to continue',
    );
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('Content Studio refreshes an approximate upload warning after another tab saves media', async () => {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  let estimatedUsage = 80;
  let estimateCalls = 0;
  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
        estimateStorage: async () => {
          estimateCalls += 1;
          return { usage: estimatedUsage, quota: 100 };
        },
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    const selectedFile = new File(['123456789012345678901234567890'], 'large.mp3', { type: 'audio/mpeg' });
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => [selectedFile] });
    await React.act(async () => fileInput.dispatchEvent(new Event('change', { bubbles: true })));
    await waitFor(
      () => rootElement.querySelector('[data-testid="dialog-upload-storage-warning"]'),
      'the initial approximate storage warning',
    );
    assert.match(rootElement.querySelector('[data-testid="dialog-upload-storage-warning"]').textContent, /about 20 B remaining/);
    assert.match(rootElement.querySelector('[data-testid="dialog-upload-storage-warning"]').textContent, /Estimates are approximate/);

    // Saving through the shared repository represents another browser tab consuming local storage.
    const otherTabSong = newSongProject();
    otherTabSong.title = 'Saved in another tab';
    otherTabSong.audio = new Blob(['other tab media'], { type: 'audio/mpeg' });
    otherTabSong.audioName = 'other-tab.mp3';
    await React.act(async () => contentRepository.saveSong(otherTabSong));
    estimatedUsage = 95;

    await React.act(async () => {
      rootElement.querySelector('[data-testid="button-continue-storage-warning"]').click();
    });
    await waitFor(
      () => rootElement.querySelector('[data-testid="dialog-upload-storage-warning"]')?.textContent.includes('about 5 B remaining'),
      'the refreshed estimate after another tab saves media',
    );
    const refreshedWarning = rootElement.querySelector('[data-testid="dialog-upload-storage-warning"]').textContent;
    assert.match(refreshedWarning, /estimate changed while this warning was open/i);
    assert.match(refreshedWarning, /Estimates are approximate/);
    assert.equal(estimateCalls, 2, 'choosing to continue requests a fresh browser estimate');
    assert.equal((await contentRepository.load()).songs.length, 1, 'the selected upload still waits for the refreshed choice');

    await React.act(async () => {
      rootElement.querySelector('[data-testid="button-continue-storage-warning"]').click();
    });
    await waitFor(
      async () => (await contentRepository.load()).songs.some(song => song.audioName === 'large.mp3'),
      'the upload to continue after the refreshed warning',
    );
    const savedSongs = (await contentRepository.load()).songs;
    assert.equal(savedSongs.length, 2, 'the upload is saved without replacing the other tab’s media');
    assert.ok(savedSongs.some(song => song.title === 'Saved in another tab'));
    assert.equal(estimateCalls, 3, 'the refreshed warning is checked again before continuing');
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('Content Studio uploads after a fresh estimate shows enough room', async () => {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  let estimatedUsage = 80;
  let estimateCalls = 0;
  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
        estimateStorage: async () => {
          estimateCalls += 1;
          return { usage: estimatedUsage, quota: 100 };
        },
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    const selectedFile = new File(['123456789012345678901234567890'], 'now-fits.mp3', { type: 'audio/mpeg' });
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => [selectedFile] });
    await React.act(async () => fileInput.dispatchEvent(new Event('change', { bubbles: true })));
    await waitFor(
      () => rootElement.querySelector('[data-testid="dialog-upload-storage-warning"]'),
      'the initial insufficient-storage warning',
    );

    const otherTabSong = newSongProject();
    otherTabSong.title = 'Saved in another tab';
    otherTabSong.audio = new Blob(['other tab media'], { type: 'audio/mpeg' });
    otherTabSong.audioName = 'other-tab.mp3';
    await React.act(async () => contentRepository.saveSong(otherTabSong));
    estimatedUsage = 60;

    await React.act(async () => {
      rootElement.querySelector('[data-testid="button-continue-storage-warning"]').click();
    });
    await waitFor(
      async () => (await contentRepository.load()).songs.some(song => song.audioName === 'now-fits.mp3'),
      'the selected upload to save using the improved estimate',
    );

    const savedSongs = (await contentRepository.load()).songs;
    assert.equal(rootElement.querySelector('[data-testid="dialog-upload-storage-warning"]'), null,
      'a sufficient fresh estimate does not reopen the warning');
    assert.equal(savedSongs.length, 2, 'the upload is added without replacing the other tab’s saved item');
    assert.ok(savedSongs.some(song => song.audioName === 'now-fits.mp3'), 'the selected file is saved');
    assert.ok(savedSongs.some(song => song.title === 'Saved in another tab'), 'the other tab’s content remains intact');
    assert.equal(estimateCalls, 2, 'continuing requests one fresh estimate before saving');
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('Content Studio lets users cancel an upload flagged by the storage estimate', async () => {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
        estimateStorage: async () => ({ usage: 90, quota: 100 }),
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    Object.defineProperty(fileInput, 'files', {
      configurable: true,
      get: () => [new File(['12345678901'], 'large.mp3', { type: 'audio/mpeg' })],
    });
    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await waitFor(
      () => rootElement.querySelector('[data-testid="dialog-upload-storage-warning"]'),
      'the pre-upload storage warning',
    );
    await React.act(async () => {
      rootElement.querySelector('[data-testid="button-cancel-storage-warning"]').click();
    });

    assert.equal(rootElement.querySelector('[data-testid="dialog-upload-storage-warning"]'), null);
    assert.equal((await contentRepository.load()).songs.length, 0, 'cancelling does not save the selected file');
    assert.equal(rootElement.querySelector('[data-testid="failed-media-uploads"]'), null, 'cancelling does not create a failed-save retry row');
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('Content Studio keeps a failed retry usable after cancelling its storage warning', async () => {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const originalSaveSong = contentRepository.saveSong;
  let saveCalls = 0;
  let estimateCalls = 0;
  let savePatched = false;
  let estimatedUsage = 0;
  const filename = 'cancelled-storage-retry.mp3';

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
        estimateStorage: async () => {
          estimateCalls += 1;
          return { usage: estimatedUsage, quota: 100 };
        },
      }));
    });

    contentRepository.saveSong = async (...args) => {
      saveCalls += 1;
      if (saveCalls === 1) throw new Error('Simulated initial save failure');
      return originalSaveSong.apply(contentRepository, args);
    };
    savePatched = true;

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput, 'media file picker is rendered');
    Object.defineProperty(fileInput, 'files', {
      configurable: true,
      get: () => [new File(['retry after cancelling warning'], filename, { type: 'audio/mpeg' })],
    });
    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });

    const failedRow = () => rootElement.querySelector('[data-testid^="failed-media-upload-"]');
    await waitFor(
      () => failedRow()?.querySelector('[data-testid^="button-retry-media-"]')?.textContent === 'Retry upload',
      'the initial save failure',
    );
    assert.equal(estimateCalls, 1, 'the initial upload passes its storage check');

    estimatedUsage = 100;
    await React.act(async () => {
      failedRow().querySelector('[data-testid^="button-retry-media-"]').click();
    });
    await waitFor(
      () => rootElement.querySelector('[data-testid="dialog-upload-storage-warning"]'),
      'the retry storage warning',
    );
    assert.equal(saveCalls, 1, 'the retry waits for a decision before saving');

    await React.act(async () => {
      rootElement.querySelector('[data-testid="button-cancel-storage-warning"]').click();
    });
    assert.equal(rootElement.querySelector('[data-testid="dialog-upload-storage-warning"]'), null,
      'cancelling closes the storage warning');
    assert.ok(failedRow()?.textContent.includes(filename), 'the failed upload stays visible');
    const retryButton = failedRow().querySelector('[data-testid^="button-retry-media-"]');
    const dismissButton = failedRow().querySelector('[data-testid^="button-dismiss-media-"]');
    assert.equal(retryButton.textContent, 'Retry upload', 'the retry label is not left busy');
    assert.equal(retryButton.disabled, false, 'retry is available after cancelling');
    assert.equal(dismissButton.disabled, false, 'dismissal is available after cancelling');
    assert.equal(saveCalls, 1, 'cancelling does not attempt the save');
    assert.equal((await contentRepository.load()).songs.length, 0, 'cancelling does not save the file');

    estimatedUsage = 0;
    await React.act(async () => retryButton.click());
    await waitFor(
      async () => (await contentRepository.load()).songs.some(song => song.audioName === filename),
      'the later retry to save the file',
    );
    await waitFor(() => !failedRow(), 'the successful retry row to clear');
    assert.equal(estimateCalls, 3, 'each upload attempt checks estimated storage');
    assert.equal(saveCalls, 2, 'the later retry reaches the save');
  } finally {
    if (savePatched) contentRepository.saveSong = originalSaveSong;
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('Content Studio restores selected batch retry controls after cancelling its storage warning', async () => {
  clearFailedMediaUploads();
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const originalSaveSong = contentRepository.saveSong;
  let saveCalls = 0;
  let estimateCalls = 0;
  let savePatched = false;
  let estimatedUsage = 0;
  const files = [
    new File(['first retry media'], 'first-cancelled-batch.mp3', { type: 'audio/mpeg' }),
    new File(['second retry media'], 'second-cancelled-batch.mp3', { type: 'audio/mpeg' }),
  ];

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
        estimateStorage: async () => {
          estimateCalls += 1;
          return { usage: estimatedUsage, quota: 100 };
        },
      }));
    });

    contentRepository.saveSong = async (...args) => {
      saveCalls += 1;
      if (saveCalls <= files.length) throw new Error('Simulated initial save failure');
      return originalSaveSong.apply(contentRepository, args);
    };
    savePatched = true;

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput, 'media file picker is rendered');
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => files });
    await React.act(async () => fileInput.dispatchEvent(new Event('change', { bubbles: true })));

    const rows = () => [...rootElement.querySelectorAll('[data-testid^="failed-media-upload-"]')];
    await waitFor(() => rows().length === files.length, 'both initial saves to fail');
    assert.equal(estimateCalls, 1, 'the initial batch receives a storage estimate');

    for (const row of rows()) {
      await React.act(async () => row.querySelector('[data-testid^="checkbox-select-failed-media-"]').click());
    }
    const selectedRetryButton = () => rootElement.querySelector('[data-testid="button-retry-selected-media"]');
    assert.equal(selectedRetryButton().textContent, 'Retry selected (2)');

    estimatedUsage = 100;
    await React.act(async () => selectedRetryButton().click());
    await waitFor(
      () => rootElement.querySelector('[data-testid="dialog-upload-storage-warning"]'),
      'the selected retry storage warning',
    );
    assert.equal(saveCalls, files.length, 'the batch waits without starting saves');

    await React.act(async () => {
      rootElement.querySelector('[data-testid="button-cancel-storage-warning"]').click();
    });
    assert.equal(rootElement.querySelector('[data-testid="dialog-upload-storage-warning"]'), null,
      'cancelling closes the storage warning');
    assert.equal(rows().length, files.length, 'both failed rows remain visible');
    assert.equal(selectedRetryButton().disabled, false, 'batch retry is restored after cancelling');
    assert.equal(selectedRetryButton().textContent, 'Retry selected (2)', 'both selected files remain selected');
    for (const row of rows()) {
      assert.equal(row.querySelector('[data-testid^="checkbox-select-failed-media-"]').checked, true,
        'each failed row remains selected');
      assert.equal(row.querySelector('[data-testid^="button-retry-media-"]').disabled, false,
        'individual retry is restored');
      assert.equal(row.querySelector('[data-testid^="button-dismiss-media-"]').disabled, false,
        'dismissal is restored');
    }
    assert.equal(saveCalls, files.length, 'cancelling does not attempt either save');
    assert.equal((await contentRepository.load()).songs.length, 0, 'cancelling does not save either file');

    estimatedUsage = 0;
    await React.act(async () => selectedRetryButton().click());
    await waitFor(
      async () => {
        const saved = await contentRepository.load();
        return files.every(file => saved.songs.some(song => song.audioName === file.name));
      },
      'both selected files to save on retry',
    );
    await waitFor(() => !rootElement.querySelector('[data-testid="failed-media-uploads"]'),
      'the successful batch retry rows to clear');
    assert.equal(estimateCalls, 3, 'each retry attempt checks estimated storage');
    assert.equal(saveCalls, files.length * 2, 'the later batch retry saves both files');
  } finally {
    if (savePatched) contentRepository.saveSong = originalSaveSong;
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('Content Studio checks queued uploads after cancelling a failed retry storage warning', async () => {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const originalSaveSong = contentRepository.saveSong;
  let saveCalls = 0;
  let estimateCalls = 0;
  let savePatched = false;
  let estimatedUsage = 0;
  const filename = 'queued-after-retry-warning.mp3';

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
        estimateStorage: async () => {
          estimateCalls += 1;
          return { usage: estimatedUsage, quota: 100 };
        },
      }));
    });

    contentRepository.saveSong = async (...args) => {
      saveCalls += 1;
      if (saveCalls === 1) throw new Error('Simulated initial save failure');
      return originalSaveSong.apply(contentRepository, args);
    };
    savePatched = true;

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput, 'media file picker is rendered');
    let selectedFiles = [new File(['failed retry'], 'failed-retry.mp3', { type: 'audio/mpeg' })];
    Object.defineProperty(fileInput, 'files', {
      configurable: true,
      get: () => selectedFiles,
    });
    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    selectedFiles = [];

    const failedRow = () => rootElement.querySelector('[data-testid^="failed-media-upload-"]');
    await waitFor(
      () => failedRow()?.querySelector('[data-testid^="button-retry-media-"]')?.textContent === 'Retry upload',
      'the initial save failure',
    );
    assert.equal(estimateCalls, 1, 'the initial upload passes its storage check');

    estimatedUsage = 100;
    await React.act(async () => {
      failedRow().querySelector('[data-testid^="button-retry-media-"]').click();
    });
    await waitFor(
      () => rootElement.querySelector('[data-testid="dialog-upload-storage-warning"]'),
      'the failed retry storage warning',
    );
    assert.equal(saveCalls, 1, 'the failed retry waits for a storage decision');

    selectedFiles = [new File(['queued upload'], filename, { type: 'audio/mpeg' })];
    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    selectedFiles = [];
    assert.match(
      rootElement.querySelector('[data-testid="status-queued-media-selections"]')?.textContent ?? '',
      /1 additional file is waiting/,
      'the new selection waits in the queue while the retry warning is open',
    );

    await React.act(async () => {
      rootElement.querySelector('[data-testid="button-cancel-storage-warning"]').click();
    });
    await waitFor(
      () => estimateCalls === 3 && rootElement.querySelector('[data-testid="dialog-upload-storage-warning"]'),
      'the queued upload to receive its own storage check and warning',
    );
    assert.equal(saveCalls, 1, 'neither cancelling the retry nor checking the queued file saves it');
    assert.ok(failedRow()?.textContent.includes('failed-retry.mp3'),
      'the original failed upload remains visible while the queued file is checked');

    await React.act(async () => {
      rootElement.querySelector('[data-testid="button-cancel-storage-warning"]').click();
    });
    await waitFor(
      () => rootElement.querySelector('[data-testid="status-queued-media-selections"]') === null,
      'the queued selection to leave the waiting queue after its check',
    );
    const retryButton = failedRow()?.querySelector('[data-testid^="button-retry-media-"]');
    assert.equal(retryButton?.textContent, 'Retry upload', 'the original failed upload remains retryable');
    assert.equal(retryButton?.disabled, false, 'the original retry action remains enabled');
    assert.equal(saveCalls, 1, 'cancelling both warnings does not save either file');
    assert.equal((await contentRepository.load()).songs.length, 0, 'cancelled files are not added to the library');
  } finally {
    if (savePatched) contentRepository.saveSong = originalSaveSong;
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

async function expectRepeatedRetryClicks({ filename, type, retrySaveMethod, savedMediaName }) {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const originalPut = IDBObjectStore.prototype.put;
  const originalRetrySave = contentRepository[retrySaveMethod];
  let putPatched = false;
  let retrySavePatched = false;
  let failureRemaining = true;
  let retrySaveCalls = 0;
  let failRetrySave;

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput, 'media file picker is rendered');
    const selectedFile = new File(['retry once'], filename, { type });
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => [selectedFile] });

    IDBObjectStore.prototype.put = function (...args) {
      const request = originalPut.apply(this, args);
      if (failureRemaining) {
        failureRemaining = false;
        request.addEventListener('success', () => this.transaction.abort(), { once: true });
      }
      return request;
    };
    putPatched = true;

    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const retryRow = () => rootElement.querySelector('[data-testid^="failed-media-upload-"]');
    await waitFor(
      () => retryRow()?.querySelector('button')?.textContent === 'Retry upload',
      'the failed upload retry action',
    );

    IDBObjectStore.prototype.put = originalPut;
    putPatched = false;
    contentRepository[retrySaveMethod] = (...args) => {
      retrySaveCalls += 1;
      if (retrySaveCalls === 1) {
        return new Promise((resolve, reject) => {
          failRetrySave = () => reject(new Error('simulated storage failure'));
        });
      }
      return originalRetrySave.apply(contentRepository, args);
    };
    retrySavePatched = true;

    const retryButton = retryRow().querySelector('button');
    await React.act(async () => {
      retryButton.click();
      retryButton.click();
    });

    assert.equal(retrySaveCalls, 1, 'repeated clicks start only one save');
    assert.equal(retryButton.disabled, true, 'the retry action stays unavailable while saving');
    assert.equal(retryButton.textContent, 'Retrying…', 'the pending retry is visible');
    assert.equal(typeof failRetrySave, 'function', 'the retry save is being held pending');

    await React.act(async () => {
      failRetrySave();
    });
    await waitFor(
      () => retryRow()?.querySelector('button')?.textContent === 'Retry upload',
      'the failed retry action to become available again',
    );

    assert.ok(retryRow()?.textContent.includes(filename), 'the failed upload remains in the retry list');
    assert.equal(retryRow().querySelector('button').disabled, false, 'the retry action is enabled after failure');
    assert.equal(retrySaveCalls, 1, 'repeated clicks still started only one failed retry save');
    assert.equal((await contentRepository.load()).songs.length, 0, 'the failed retry did not create a library record');

    await React.act(async () => {
      retryRow().querySelector('button').click();
    });
    await waitFor(
      async () => !retryRow()
        && (await contentRepository.load()).songs.some(song => song[savedMediaName] === filename),
      'the next retry to save and leave the retry list',
    );

    const savedSongs = (await contentRepository.load()).songs;
    assert.equal(savedSongs.length, 1, 'the later retry creates exactly one library record');
    assert.equal(retrySaveCalls, 2, 'a new save starts after the failed retry releases the guard');
    assert.equal(retryRow(), null, 'the failure row clears after the later retry succeeds');
  } finally {
    if (putPatched) IDBObjectStore.prototype.put = originalPut;
    if (retrySavePatched) contentRepository[retrySaveMethod] = originalRetrySave;
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
}

test('Content Studio prevents repeated clicks from duplicating MP3 and MP4 retry saves', async () => {
  await expectRepeatedRetryClicks({
    filename: 'single-retry.mp3',
    type: 'audio/mpeg',
    retrySaveMethod: 'saveSong',
    savedMediaName: 'audioName',
  });
  await expectRepeatedRetryClicks({
    filename: 'single-retry.mp4',
    type: 'video/mp4',
    retrySaveMethod: 'saveSunoVideo',
    savedMediaName: 'videoName',
  });
});

async function expectUnavailableEstimateRetry({ filename, type, retrySaveMethod, savedMediaName }) {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const originalPut = IDBObjectStore.prototype.put;
  const originalRetrySave = contentRepository[retrySaveMethod];
  let putPatched = false;
  let retrySavePatched = false;
  let estimateUnavailable = false;
  let estimateCalls = 0;
  let initialSaveFailed = false;
  let retrySaveCalls = 0;

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
        estimateStorage: async () => {
          estimateCalls += 1;
          if (estimateUnavailable) throw new Error('Storage estimate unavailable');
          return null;
        },
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput, 'media file picker is rendered');
    const selectedFile = new File(['retry after estimate failure'], filename, { type });
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => [selectedFile] });

    IDBObjectStore.prototype.put = function (...args) {
      const request = originalPut.apply(this, args);
      if (!initialSaveFailed && this.name === 'songs') {
        initialSaveFailed = true;
        request.addEventListener('success', () => this.transaction.abort(), { once: true });
      }
      return request;
    };
    putPatched = true;

    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });

    const retryRow = () => rootElement.querySelector('[data-testid^="failed-media-upload-"]');
    await waitFor(() => retryRow()?.querySelector('button')?.textContent === 'Retry upload', 'the initial upload failure');
    IDBObjectStore.prototype.put = originalPut;
    putPatched = false;

    contentRepository[retrySaveMethod] = (...args) => {
      retrySaveCalls += 1;
      if (retrySaveCalls === 1) return Promise.reject(new Error('simulated retry save failure'));
      return originalRetrySave.apply(contentRepository, args);
    };
    retrySavePatched = true;
    estimateUnavailable = true;

    await React.act(async () => retryRow().querySelector('button').click());
    await waitFor(
      () => retrySaveCalls === 1 && retryRow()?.querySelector('button')?.textContent === 'Retry upload',
      'the failed retry save to return to an available state',
    );

    assert.equal(estimateCalls, 2, 'the retry requested a storage estimate and handled its rejection');
    assert.ok(retryRow()?.textContent.includes(filename), 'the failed retry remains in the retry list');
    assert.equal(retryRow().querySelector('button').disabled, false, 'the retry action is enabled after save failure');
    assert.equal((await contentRepository.load()).songs.length, 0, 'the failed retry did not save a library item');

    await React.act(async () => retryRow().querySelector('button').click());
    await waitFor(
      async () => !retryRow()
        && (await contentRepository.load()).songs.some(song => song[savedMediaName] === filename),
      'the later retry to save and clear the failed-upload row',
    );

    assert.equal(estimateCalls, 3, 'the later retry also proceeds after the estimate rejects');
    assert.equal(retrySaveCalls, 2, 'both retry clicks reached the save attempt');
    assert.equal(retryRow(), null, 'the failed-upload row clears after the save succeeds');
  } finally {
    if (putPatched) IDBObjectStore.prototype.put = originalPut;
    if (retrySavePatched) contentRepository[retrySaveMethod] = originalRetrySave;
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
}

test('Content Studio keeps MP3 and MP4 retries working when storage estimates reject', async () => {
  await expectUnavailableEstimateRetry({
    filename: 'estimate-reject.mp3',
    type: 'audio/mpeg',
    retrySaveMethod: 'saveSong',
    savedMediaName: 'audioName',
  });
  await expectUnavailableEstimateRetry({
    filename: 'estimate-reject.mp4',
    type: 'video/mp4',
    retrySaveMethod: 'saveSunoVideo',
    savedMediaName: 'videoName',
  });
});

test('Content Studio dismisses one failed upload without changing saved tracks', async () => {
  await contentRepository.clear();
  const original = makeExistingSong({ audio: true, video: false });
  await contentRepository.saveSong(original);
  const before = await contentRepository.load();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const originalPut = IDBObjectStore.prototype.put;
  let failuresRemaining = 2;
  let putPatched = false;

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput, 'media file picker is rendered');
    const files = [
      new File(['keep retrying this'], 'keep-retrying.mp3', { type: 'audio/mpeg' }),
      new File(['dismiss this'], 'dismiss-this.mp3', { type: 'audio/mpeg' }),
    ];
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => files });

    IDBObjectStore.prototype.put = function (...args) {
      const request = originalPut.apply(this, args);
      if (this.name === 'songs' && failuresRemaining > 0) {
        failuresRemaining -= 1;
        request.addEventListener('success', () => this.transaction.abort(), { once: true });
      }
      return request;
    };
    putPatched = true;

    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });

    const failedRows = () => [...rootElement.querySelectorAll('[data-testid^="failed-media-upload-"]')];
    await waitFor(
      () => failedRows().length === 2
        && failedRows().every(row => row.querySelector('[data-testid^="button-dismiss-media-"]')),
      'both failed uploads and their dismiss actions',
    );
    assert.equal(failuresRemaining, 0, 'both initial saves were forced to fail');

    const dismissedRow = failedRows().find(row => row.textContent.includes('dismiss-this.mp3'));
    const retainedRow = failedRows().find(row => row.textContent.includes('keep-retrying.mp3'));
    assert.ok(dismissedRow, 'the unwanted failed upload has its own row');
    const dismissedUploadId = dismissedRow.dataset.testid.replace('failed-media-upload-', '');
    const dismissButton = dismissedRow.querySelector('[data-testid^="button-dismiss-media-"]');
    assert.equal(dismissButton.getAttribute('aria-label'), 'Dismiss dismiss-this.mp3, 12 B, audio/mpeg, failed upload 2', 'the dismiss action identifies the associated filename, size, media type, and row');
    const dismissedSelection = dismissedRow.querySelector(`[data-testid="checkbox-select-failed-media-${dismissedUploadId}"]`);
    assert.ok(dismissedSelection, 'the dismissed upload can be selected for a batch retry');
    await React.act(async () => dismissedSelection.click());
    assert.equal(dismissedSelection.checked, true, 'the dismissed upload was selected before dismissal');
    assert.ok(retainedRow, 'the other failed upload has a separate row');

    await React.act(async () => {
      dismissButton.click();
    });

    await waitFor(
      () => !rootElement.querySelector(`[data-testid="${dismissedRow.dataset.testid}"]`)
        && Boolean(rootElement.querySelector(`[data-testid="${retainedRow.dataset.testid}"]`)),
      'only the dismissed upload to leave the retry list',
    );
    const undoButton = rootElement.querySelector('[data-testid="button-undo-dismiss-media"]');
    assert.ok(undoButton, 'dismissing an upload offers a short-lived undo action');
    const remainingRetryButton = rootElement.querySelector(
      `[data-testid="${retainedRow.dataset.testid}"] [data-testid^="button-retry-media-"]`,
    );
    assert.ok(remainingRetryButton, 'the other upload still has a retry action');
    assert.equal(remainingRetryButton.disabled, false, 'the other retry action remains enabled');

    const afterDismiss = await contentRepository.load();
    assert.equal(afterDismiss.songs.length, before.songs.length, 'dismissing a failure does not add a saved library item');
    const savedOriginal = afterDismiss.songs.find(song => song.id === original.id);
    assert.ok(savedOriginal, 'dismissing a failure keeps the saved library item');
    assert.equal(savedOriginal.audioName, 'original.mp3', 'dismissing a failure does not replace saved media');
    assert.equal(await savedOriginal.audio.text(), 'original mp3', 'the saved media contents remain unchanged');

    await React.act(async () => undoButton.click());
    const restoredRow = () => rootElement.querySelector(`[data-testid="${dismissedRow.dataset.testid}"]`);
    await waitFor(() => Boolean(restoredRow()), 'only the dismissed upload to return to the retry list');
    assert.equal(rootElement.querySelector('[data-testid="button-undo-dismiss-media"]'), null, 'using undo clears its notice');
    assert.equal(restoredRow().querySelector(`[data-testid="checkbox-select-failed-media-${dismissedUploadId}"]`).checked, true, 'undo restores the upload’s previous batch selection');
    assert.equal(rootElement.querySelectorAll('[data-testid^="failed-media-upload-"]').length, 2, 'undo restores one row without duplicating the other failure');
    const afterUndo = await contentRepository.load();
    assert.equal(afterUndo.songs.length, before.songs.length, 'undo does not add a saved library item');
    assert.equal(afterUndo.songs.find(song => song.id === original.id).audioName, 'original.mp3', 'undo leaves the saved library item unchanged');
    const restoredRetryButton = restoredRow().querySelector('[data-testid^="button-retry-media-"]');
    assert.ok(restoredRetryButton, 'the restored upload has a retry action');
    await React.act(async () => restoredRetryButton.click());
    await waitFor(
      async () => !restoredRow() && (await contentRepository.load()).songs.length === before.songs.length + 1,
      'the restored original file to retry successfully',
    );
    const afterRestoredRetry = await contentRepository.load();
    const restoredSong = afterRestoredRetry.songs.find(song => song.audioName === 'dismiss-this.mp3');
    assert.ok(restoredSong, 'retrying the restored row saves the dismissed upload');
    assert.equal(await restoredSong.audio.text(), 'dismiss this', 'undo preserved the original selected file contents');

    await React.act(async () => remainingRetryButton.click());
    await waitFor(
      async () => !rootElement.querySelector(`[data-testid="${retainedRow.dataset.testid}"]`)
        && (await contentRepository.load()).songs.length === before.songs.length + 2,
      'the remaining upload to stay retryable and save successfully',
    );
    const afterRetry = await contentRepository.load();
    assert.equal(afterRetry.songs.length, before.songs.length + 2, 'the two successful retries each add one library item');
    assert.ok(afterRetry.songs.some(song => song.audioName === 'keep-retrying.mp3'));
    assert.ok(afterRetry.songs.some(song => song.audioName === 'dismiss-this.mp3'));
  } finally {
    if (putPatched) IDBObjectStore.prototype.put = originalPut;
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

async function expectSameNamedFailedUploadsRetryIndependently({ filename, type, mediaSlot, fileContents }) {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const originalPut = IDBObjectStore.prototype.put;
  let failuresRemaining = 2;
  let putPatched = false;

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput, 'media file picker is rendered');
    const files = [
      new File([fileContents[0]], filename, { type: type[0] }),
      new File([fileContents[1]], filename, { type: type[1] }),
    ];
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => files });

    IDBObjectStore.prototype.put = function (...args) {
      const request = originalPut.apply(this, args);
      if (this.name === 'songs' && failuresRemaining > 0) {
        failuresRemaining -= 1;
        request.addEventListener('success', () => this.transaction.abort(), { once: true });
      }
      return request;
    };
    putPatched = true;

    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });

    const failedRows = () => [...rootElement.querySelectorAll('[data-testid^="failed-media-upload-"]')];
    await waitFor(
      () => failedRows().length === 2
        && failedRows().every(row => row.textContent.includes(filename)
          && row.querySelector('button')?.textContent === 'Retry upload'),
      'both same-named failed uploads and their separate retry actions',
    );
    const [firstRow, secondRow] = failedRows();
    assert.notEqual(firstRow.dataset.testid, secondRow.dataset.testid, 'each same-named upload has a unique retry row');
    const firstDetails = firstRow.querySelector('[data-testid^="failed-media-details-"]');
    const secondDetails = secondRow.querySelector('[data-testid^="failed-media-details-"]');
    assert.ok(firstDetails, 'the first failed upload shows file details');
    assert.ok(secondDetails, 'the second failed upload shows file details');
    assert.match(firstDetails.textContent, new RegExp(`${fileContents[0].length} B · ${type[0].replace('/', '\\/')}`), 'the first row shows its file size and media type');
    assert.match(secondDetails.textContent, new RegExp(`${fileContents[1].length} B · ${type[1].replace('/', '\\/')}`), 'the second row shows its distinct file size and media type');
    const firstRetry = firstRow.querySelector('[data-testid^="button-retry-media-"]');
    let secondRetry = secondRow.querySelector('[data-testid^="button-retry-media-"]');
    assert.equal(firstRetry.getAttribute('aria-label'), `Retry upload ${filename}, ${fileContents[0].length} B, ${type[0]}`);
    assert.equal(secondRetry.getAttribute('aria-label'), `Retry upload ${filename}, ${fileContents[1].length} B, ${type[1]}`);
    if (fileContents[0].length !== fileContents[1].length || type[0] !== type[1]) {
      assert.notEqual(firstRetry.getAttribute('aria-label'), secondRetry.getAttribute('aria-label'), 'same-named files with different size and media type have distinct accessible retry names');
    }
    const firstDismiss = firstRow.querySelector('[data-testid^="button-dismiss-media-"]');
    const secondDismiss = secondRow.querySelector('[data-testid^="button-dismiss-media-"]');
    assert.equal(firstDismiss.getAttribute('aria-label'), `Dismiss ${filename}, ${fileContents[0].length} B, ${type[0]}, failed upload 1`);
    assert.equal(secondDismiss.getAttribute('aria-label'), `Dismiss ${filename}, ${fileContents[1].length} B, ${type[1]}, failed upload 2`);
    assert.notEqual(firstDismiss.getAttribute('aria-label'), secondDismiss.getAttribute('aria-label'), 'same-named uploads have distinct accessible dismiss names');
    if (fileContents[0].length === fileContents[1].length && type[0] === type[1]) {
      assert.match(firstDismiss.getAttribute('aria-label'), /failed upload 1$/, 'the first otherwise-identical file is identified by its row position');
      assert.match(secondDismiss.getAttribute('aria-label'), /failed upload 2$/, 'the second otherwise-identical file is identified by its row position');
    }
    assert.equal(failuresRemaining, 0, 'both initial saves were forced to fail');
    assert.equal((await contentRepository.load()).songs.length, 0, 'failed files are not saved');

    if (fileContents[0].length === fileContents[1].length && type[0] === type[1]) {
      await React.act(async () => secondDismiss.click());
      await waitFor(
        () => !rootElement.querySelector(`[data-testid="${secondRow.dataset.testid}"]`)
          && Boolean(rootElement.querySelector(`[data-testid="${firstRow.dataset.testid}"]`)),
        'dismissing the second identical upload to leave only the first row',
      );
      await React.act(async () => rootElement.querySelector('[data-testid="button-undo-dismiss-media"]').click());
      await waitFor(
        () => Boolean(rootElement.querySelector(`[data-testid="${secondRow.dataset.testid}"]`)),
        'undo to restore the specifically dismissed identical upload',
      );
      secondRetry = rootElement.querySelector(`[data-testid="${secondRow.dataset.testid}"] [data-testid^="button-retry-media-"]`);
    }

    await React.act(async () => secondRetry.click());
    await waitFor(
      async () => !rootElement.querySelector(`[data-testid="${secondRow.dataset.testid}"]`)
        && Boolean(rootElement.querySelector(`[data-testid="${firstRow.dataset.testid}"]`))
        && (await Promise.all((await contentRepository.load()).songs.map(async song =>
          song[`${mediaSlot}Name`] === filename && await song[mediaSlot]?.text() === fileContents[1]))).some(Boolean),
      'the second file to save while only its failure row clears',
    );
    let savedSongs = (await contentRepository.load()).songs;
    assert.equal(savedSongs.length, 1, 'retrying one duplicate filename saves exactly one item');
    assert.equal(await savedSongs[0][mediaSlot]?.text(), fileContents[1], 'the second retry saves its own media contents');
    assert.equal(
      rootElement.querySelector(`[data-testid="${firstRow.dataset.testid}"]`)?.querySelector('button')?.textContent,
      'Retry upload',
      'the other same-named upload remains independently retryable',
    );

    const firstRetryAfterSecond = rootElement.querySelector(`[data-testid="${firstRow.dataset.testid}"]`).querySelector('button');
    await React.act(async () => firstRetryAfterSecond.click());
    await waitFor(
      async () => !rootElement.querySelector(`[data-testid="${firstRow.dataset.testid}"]`)
        && !rootElement.querySelector('[data-testid="failed-media-uploads"]')
        && (await contentRepository.load()).songs.length === 2,
      'the first file to save and clear the remaining failure row',
    );

    savedSongs = (await contentRepository.load()).songs;
    const savedFileContents = await Promise.all(savedSongs.map(song => song[mediaSlot]?.text()));
    assert.equal(savedSongs.length, 2, 'each same-named upload has its own saved record');
    assert.deepEqual(savedFileContents.sort(), [...fileContents].sort());
  } finally {
    if (putPatched) IDBObjectStore.prototype.put = originalPut;
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
}

test('Content Studio keeps same-named failed MP3 and MP4 uploads independently retryable', async () => {
  await expectSameNamedFailedUploadsRetryIndependently({
    filename: 'duplicate.mp3',
    type: ['audio/mpeg', 'audio/ogg'],
    mediaSlot: 'audio',
    fileContents: ['first batch audio', 'second batch audio'],
  });
  await expectSameNamedFailedUploadsRetryIndependently({
    filename: 'duplicate.mp4',
    type: ['video/mp4', 'video/mp4'],
    mediaSlot: 'video',
    fileContents: ['first batch video', 'other batch video'],
  });
});

test('Content Studio keeps both same-named MP4 retries after another IndexedDB failure', async () => {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const originalPut = IDBObjectStore.prototype.put;
  let failuresRemaining = 3;
  let putPatched = false;
  const filename = 'duplicate-retry.mp4';
  const fileContents = ['first duplicate video', 'second duplicate video'];

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput, 'media file picker is rendered');
    const files = fileContents.map(content => new File([content], filename, { type: 'video/mp4' }));
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => files });

    IDBObjectStore.prototype.put = function (...args) {
      const request = originalPut.apply(this, args);
      if (this.name === 'songs' && failuresRemaining > 0) {
        failuresRemaining -= 1;
        request.addEventListener('success', () => this.transaction.abort(), { once: true });
      }
      return request;
    };
    putPatched = true;

    await React.act(async () => {
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    });

    const failedRows = () => [...rootElement.querySelectorAll('[data-testid^="failed-media-upload-"]')];
    await waitFor(
      () => failedRows().length === 2
        && failedRows().every(row => row.textContent.includes(filename)
          && row.querySelector('[data-testid^="button-retry-media-"]')?.textContent === 'Retry upload'),
      'both same-named MP4 uploads to fail and show separate retry actions',
    );
    const [firstRow, secondRow] = failedRows();
    assert.notEqual(firstRow.dataset.testid, secondRow.dataset.testid, 'the failed videos have separate rows');
    assert.equal(failuresRemaining, 1, 'both initial MP4 saves failed');
    assert.equal((await contentRepository.load()).songs.length, 0, 'neither failed MP4 was saved');

    await React.act(async () => {
      firstRow.querySelector('[data-testid^="button-retry-media-"]').click();
    });
    await waitFor(
      () => failedRows().length === 2
        && failedRows().every(row => row.querySelector('[data-testid^="button-retry-media-"]')?.textContent === 'Retry upload'),
      'the retry failure to leave both same-named rows available',
    );
    assert.equal(failuresRemaining, 0, 'the IndexedDB failure also occurred on the first retry');
    assert.ok(rootElement.querySelector(`[data-testid="${firstRow.dataset.testid}"]`), 'the retried row remains visible after failure');
    assert.ok(rootElement.querySelector(`[data-testid="${secondRow.dataset.testid}"]`), 'the other same-named row remains visible');
    assert.equal((await contentRepository.load()).songs.length, 0, 'the failed retry saved no video bytes');

    IDBObjectStore.prototype.put = originalPut;
    putPatched = false;
    const firstRetryAgain = rootElement.querySelector(`[data-testid="${firstRow.dataset.testid}"]`)
      .querySelector('[data-testid^="button-retry-media-"]');
    await React.act(async () => firstRetryAgain.click());
    await waitFor(
      async () => !rootElement.querySelector(`[data-testid="${firstRow.dataset.testid}"]`)
        && Boolean(rootElement.querySelector(`[data-testid="${secondRow.dataset.testid}"]`))
        && (await contentRepository.load()).songs.length === 1,
      'the first video to save while the other retry row remains',
    );

    let savedSongs = (await contentRepository.load()).songs;
    assert.equal(savedSongs.length, 1, 'retrying the failed row saves only one video');
    assert.equal(savedSongs[0].videoName, filename);
    assert.equal(await savedSongs[0].video.text(), fileContents[0], 'the retry saved the matching first video bytes');
    const remainingRow = rootElement.querySelector(`[data-testid="${secondRow.dataset.testid}"]`);
    assert.equal(
      remainingRow.querySelector('[data-testid^="button-retry-media-"]').textContent,
      'Retry upload',
      'the other same-named video remains retryable',
    );

    await React.act(async () => {
      remainingRow.querySelector('[data-testid^="button-retry-media-"]').click();
    });
    await waitFor(
      async () => failedRows().length === 0 && (await contentRepository.load()).songs.length === 2,
      'the remaining same-named video to save when retried',
    );
    savedSongs = (await contentRepository.load()).songs;
    const savedContents = await Promise.all(savedSongs.map(song => song.video.text()));
    assert.deepEqual(savedContents.sort(), [...fileContents].sort(), 'each same-named row saves its own video bytes');
  } finally {
    if (putPatched) IDBObjectStore.prototype.put = originalPut;
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('Content Studio retries selected failed uploads together and keeps only failed rows', async () => {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const originalPut = IDBObjectStore.prototype.put;
  const originalSaveSong = contentRepository.saveSong;
  let putPatched = false;
  let saveSongPatched = false;
  let initialFailuresRemaining = 2;
  let retryCalls = 0;
  let failPendingRetry;

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    const files = [
      new File(['keep retrying after batch'], 'batch-fail.mp4', { type: 'video/mp4' }),
      new File(['save this batch item'], 'batch-success.mp3', { type: 'audio/mpeg' }),
    ];
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => files });
    IDBObjectStore.prototype.put = function (...args) {
      const request = originalPut.apply(this, args);
      if (this.name === 'songs' && initialFailuresRemaining > 0) {
        initialFailuresRemaining -= 1;
        request.addEventListener('success', () => this.transaction.abort(), { once: true });
      }
      return request;
    };
    putPatched = true;

    await React.act(async () => fileInput.dispatchEvent(new Event('change', { bubbles: true })));
    const failedRows = () => [...rootElement.querySelectorAll('[data-testid^="failed-media-upload-"]')];
    await waitFor(() => failedRows().length === 2, 'both initial upload failures');
    IDBObjectStore.prototype.put = originalPut;
    putPatched = false;

    contentRepository.saveSong = (...args) => {
      retryCalls += 1;
      const [song] = args;
      if (song.videoName === 'batch-fail.mp4' && retryCalls === 1) {
        return new Promise((resolve, reject) => {
          failPendingRetry = () => reject(new Error('simulated storage remains full'));
        });
      }
      return originalSaveSong.apply(contentRepository, args);
    };
    saveSongPatched = true;

    const checkboxes = [...rootElement.querySelectorAll('[data-testid^="checkbox-select-failed-media-"]')];
    assert.equal(checkboxes.length, 2, 'each failed upload can be selected for a batch retry');
    await React.act(async () => checkboxes.forEach(checkbox => checkbox.click()));
    const retrySelected = rootElement.querySelector('[data-testid="button-retry-selected-media"]');
    assert.equal(retrySelected.textContent, 'Retry selected (2)');
    await React.act(async () => {
      retrySelected.click();
      retrySelected.click();
    });
    await waitFor(() => typeof failPendingRetry === 'function', 'the first batch save to be held pending');
    assert.equal(retryCalls, 1, 'repeated batch clicks do not start duplicate saves');
    assert.equal(retrySelected.disabled, true, 'the batch action stays disabled while saving');

    await React.act(async () => failPendingRetry());
    await waitFor(
      async () => failedRows().length === 1
        && (await contentRepository.load()).songs.some(song => song.audioName === 'batch-success.mp3'),
      'the successful file to save while only the failed file remains',
    );
    const remainingRow = failedRows()[0];
    assert.ok(remainingRow.textContent.includes('batch-fail.mp4'));
    const errorText = remainingRow.querySelector('[data-testid^="failed-media-error-"]')?.textContent;
    assert.ok(errorText, `the failed file displays its own save error; row text: ${remainingRow.textContent}`);
    assert.match(errorText, /Could not save this MP4/);
    assert.equal(retryCalls, 2, 'the selected files are each attempted once');
    assert.equal((await contentRepository.load()).songs.length, 1, 'only the successful retry is saved');
    assert.equal(rootElement.querySelector('[data-testid="button-retry-selected-media"]').textContent, 'Retry selected (1)');

    await React.act(async () => {
      rootElement.querySelector('[data-testid^="button-retry-media-"]').click();
    });
    await waitFor(
      async () => failedRows().length === 0
        && (await contentRepository.load()).songs.some(song => song.videoName === 'batch-fail.mp4'),
      'the remaining failed file to retry successfully on its own',
    );
    assert.equal((await contentRepository.load()).songs.length, 2, 'the later retry saves the remaining file');
    assert.ok((await contentRepository.load()).songs.some(song => song.audioName === 'batch-success.mp3'));
  } finally {
    if (putPatched) IDBObjectStore.prototype.put = originalPut;
    if (saveSongPatched) contentRepository.saveSong = originalSaveSong;
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('batch retry checkboxes distinguish exact duplicate uploads and retry their original files', async () => {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const originalPut = IDBObjectStore.prototype.put;
  const originalSaveSong = contentRepository.saveSong;
  let failuresRemaining = 2;
  let putPatched = false;
  let saveSongPatched = false;
  const retriedFileContents = [];

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    const files = [
      new File(['small'], 'duplicate.mp3', { type: '' }),
      new File(['other'], 'duplicate.mp3', { type: '' }),
    ];
    assert.equal(files[0].size, files[1].size, 'the duplicate files have identical sizes');
    assert.equal(files[0].type, files[1].type, 'the duplicate files have identical media types');
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => files });
    IDBObjectStore.prototype.put = function (...args) {
      const request = originalPut.apply(this, args);
      if (failuresRemaining > 0) {
        failuresRemaining -= 1;
        request.addEventListener('success', () => this.transaction.abort(), { once: true });
      }
      return request;
    };
    putPatched = true;

    await React.act(async () => fileInput.dispatchEvent(new Event('change', { bubbles: true })));
    IDBObjectStore.prototype.put = originalPut;
    putPatched = false;

    const failedRows = () => [...rootElement.querySelectorAll('[data-testid^="failed-media-upload-"]')];
    await waitFor(() => failedRows().length === 2, 'both exact duplicates to fail');
    const checkboxes = [...rootElement.querySelectorAll('[data-testid^="checkbox-select-failed-media-"]')];
    assert.equal(checkboxes.length, 2, 'each exact duplicate has its own checkbox');
    const accessibleNames = checkboxes.map(checkbox => checkbox.getAttribute('aria-label'));
    assert.ok(accessibleNames.every(name => name.includes('duplicate.mp3')));
    const exactDuplicateNames = accessibleNames.filter(name => name.includes('Media type unavailable'));
    assert.equal(exactDuplicateNames.length, 2, 'both exact duplicates use the missing-MIME fallback');
    assert.ok(exactDuplicateNames.every(name => /duplicate\.mp3, \d+ B, Media type unavailable, matching upload \d of 2 for batch retry/.test(name)));
    assert.notEqual(exactDuplicateNames[0], exactDuplicateNames[1], 'exact duplicates have distinct accessible names');

    contentRepository.saveSong = async (...args) => {
      const [song, onError] = args;
      retriedFileContents.push(await song.audio.text());
      return originalSaveSong.call(contentRepository, song, onError);
    };
    saveSongPatched = true;

    const secondFileCheckbox = checkboxes.find(checkbox => checkbox.getAttribute('aria-label').includes('matching upload 2 of 2'));
    assert.ok(secondFileCheckbox, 'the second exact duplicate can be located from its accessible name');
    await React.act(async () => secondFileCheckbox.click());
    assert.equal(secondFileCheckbox.checked, true, 'the selected duplicate is checked');
    assert.equal(checkboxes.find(checkbox => checkbox !== secondFileCheckbox).checked, false, 'the other duplicate stays unchecked');
    await React.act(async () => rootElement.querySelector('[data-testid="button-retry-selected-media"]').click());
    await waitFor(() => failedRows().length === 1, 'the selected exact duplicate to retry successfully');
    assert.deepEqual(retriedFileContents, ['other'], 'the selected duplicate retry receives its own file');
    assert.equal(failedRows().length, 1, 'only the unselected duplicate remains retryable');
    assert.equal(failedRows()[0].querySelector('[data-testid^="failed-media-details-"]').textContent, `${files[0].size} B · Media type unavailable`);
    const firstFileCheckbox = failedRows()[0].querySelector('[data-testid^="checkbox-select-failed-media-"]');
    assert.ok(firstFileCheckbox.getAttribute('aria-label').includes('Media type unavailable'));
    await React.act(async () => firstFileCheckbox.click());
    assert.equal(firstFileCheckbox.checked, true, 'the remaining duplicate can be selected independently');
    await React.act(async () => rootElement.querySelector('[data-testid="button-retry-selected-media"]').click());
    await waitFor(() => failedRows().length === 0, 'the remaining duplicate to retry successfully');
    assert.deepEqual(
      retriedFileContents,
      ['other', 'small'],
      'each duplicate checkbox retries its corresponding file',
    );
  } finally {
    if (putPatched) IDBObjectStore.prototype.put = originalPut;
    if (saveSongPatched) contentRepository.saveSong = originalSaveSong;
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('batch retry checkboxes identify files with and without MIME metadata', async () => {
  await contentRepository.clear();
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const originalPut = IDBObjectStore.prototype.put;
  let failuresRemaining = 2;
  let putPatched = false;

  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
      }));
    });

    const fileInput = rootElement.querySelector('[data-testid="input-media-upload"]');
    const files = [
      new File(['small'], 'duplicate.mp3', { type: '' }),
      new File(['the second duplicate has more content'], 'duplicate.mp3', { type: 'audio/mpeg' }),
    ];
    Object.defineProperty(fileInput, 'files', { configurable: true, get: () => files });
    IDBObjectStore.prototype.put = function (...args) {
      const request = originalPut.apply(this, args);
      if (this.name === 'songs' && failuresRemaining > 0) {
        failuresRemaining -= 1;
        request.addEventListener('success', () => this.transaction.abort(), { once: true });
      }
      return request;
    };
    putPatched = true;

    await React.act(async () => fileInput.dispatchEvent(new Event('change', { bubbles: true })));
    IDBObjectStore.prototype.put = originalPut;
    putPatched = false;

    const failedRows = () => [...rootElement.querySelectorAll('[data-testid^="failed-media-upload-"]')];
    await waitFor(() => failedRows().length === 2, 'both MIME variants to fail');
    const checkboxes = [...rootElement.querySelectorAll('[data-testid^="checkbox-select-failed-media-"]')];
    const accessibleNames = checkboxes.map(checkbox => checkbox.getAttribute('aria-label'));
    assert.ok(accessibleNames.some(name => /duplicate\.mp3, \d+ B, Media type unavailable for batch retry/.test(name)));
    assert.ok(accessibleNames.some(name => /duplicate\.mp3, \d+ B, audio\/mpeg for batch retry/.test(name)));
    assert.notEqual(accessibleNames[0], accessibleNames[1], 'known and unavailable MIME metadata remain distinguishable');
  } finally {
    if (putPatched) IDBObjectStore.prototype.put = originalPut;
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('Content Studio shows published audio covers without losing playback and keeps video posters', async () => {
  await contentRepository.clear();
  const originalCreateObjectURL = URL.createObjectURL;
  let nextUrl = 0;
  URL.createObjectURL = () => `blob:published-stream-${nextUrl++}`;

  const audioWithCover = newSongProject();
  audioWithCover.title = 'Audio with cover';
  audioWithCover.album = 'First Album';
  audioWithCover.creator = 'A. Creator';
  audioWithCover.audio = new Blob(['covered audio'], { type: 'audio/mpeg' });
  audioWithCover.audioName = 'covered.mp3';
  audioWithCover.cover = new Blob(['audio cover'], { type: 'image/png' });
  audioWithCover.coverName = 'audio-cover.png';
  audioWithCover.published = true;

  const audioWithoutCover = newSongProject();
  audioWithoutCover.title = 'Audio without cover';
  audioWithoutCover.album = '   ';
  audioWithoutCover.creator = '  ';
  audioWithoutCover.audio = new Blob(['uncovered audio'], { type: 'audio/mpeg' });
  audioWithoutCover.audioName = 'uncovered.mp3';
  audioWithoutCover.published = true;

  const videoWithPoster = newSongProject();
  videoWithPoster.title = 'Video with poster';
  videoWithPoster.album = 'Video Album';
  videoWithPoster.video = new Blob(['cover video'], { type: 'video/mp4' });
  videoWithPoster.videoName = 'cover-video.mp4';
  videoWithPoster.cover = new Blob(['video poster'], { type: 'image/png' });
  videoWithPoster.coverName = 'video-poster.png';
  videoWithPoster.published = true;

  await contentRepository.saveSongs([audioWithCover, audioWithoutCover, videoWithPoster]);

  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
      }));
    });

    await waitFor(() => [audioWithCover, audioWithoutCover, videoWithPoster]
      .every(song => rootElement.querySelector(`[data-testid="published-song-${song.id}"]`)),
    'the published audio and video entries');

    const coveredEntry = rootElement.querySelector(`[data-testid="published-song-${audioWithCover.id}"]`);
    const coveredAudio = coveredEntry.querySelector('audio');
    const audioCover = coveredEntry.querySelector('img');
    assert.equal(coveredEntry.querySelector('.row-meta')?.textContent, 'First Album · by A. Creator');
    assert.ok(audioCover, 'audio-only entry with a cover renders its artwork');
    assert.equal(audioCover.alt, 'Audio with cover cover art');
    assert.ok(audioCover.getAttribute('src'), 'audio cover image has a blob URL');
    assert.ok(coveredAudio?.controls, 'audio-only entry with a cover has playback controls');
    assert.ok(coveredAudio?.getAttribute('src'), 'audio-only entry with a cover has an audio source');

    const uncoveredEntry = rootElement.querySelector(`[data-testid="published-song-${audioWithoutCover.id}"]`);
    const uncoveredAudio = uncoveredEntry.querySelector('audio');
    assert.equal(uncoveredEntry.querySelector('.row-meta'), null, 'blank metadata does not leave an empty label');
    assert.equal(uncoveredEntry.querySelector('img'), null, 'audio-only entry without a cover does not render a broken image');
    assert.ok(uncoveredAudio?.controls, 'audio-only entry without a cover keeps playback controls');
    assert.ok(uncoveredAudio?.getAttribute('src'), 'audio-only entry without a cover retains its audio source');
    assert.equal(uncoveredAudio?.getAttribute('aria-label'), 'Play Audio without cover audio');

    const videoEntry = rootElement.querySelector(`[data-testid="published-song-${videoWithPoster.id}"]`);
    const video = videoEntry.querySelector('video');
    assert.equal(videoEntry.querySelector('.row-meta')?.textContent, 'Video Album', 'album-only metadata is shown without an empty creator label');
    assert.ok(video?.controls, 'published video keeps playback controls');
    assert.ok(video?.getAttribute('src'), 'published video retains its media source');
    assert.ok(video?.getAttribute('poster'), 'published video keeps its cover poster');
  } finally {
    URL.createObjectURL = originalCreateObjectURL;
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});

test('Content Studio puts the playlist before tracks and offers one name-based layered mixer', async () => {
  await contentRepository.clear();
  const mediaPrototype=dom.window.HTMLMediaElement.prototype;
  const mediaSourceDescriptor=Object.getOwnPropertyDescriptor(mediaPrototype,'src');
  const originalPlay=mediaPrototype.play;
  const originalPause=mediaPrototype.pause;
  const originalAudioContext=dom.window.AudioContext;
  class WaveformAudioContext{
    state='running';
    async decodeAudioData(){
      return {length:1440,numberOfChannels:1,getChannelData:()=>new Float32Array(1440).fill(0.5)};
    }
    async close(){this.state='closed';}
  }
  dom.window.AudioContext=WaveformAudioContext;
  mediaPrototype.play=function(){Object.defineProperty(this,'paused',{configurable:true,value:false});return Promise.resolve();};
  mediaPrototype.pause=function(){Object.defineProperty(this,'paused',{configurable:true,value:true});};
  const createObjectURL=URL.createObjectURL;
  URL.createObjectURL=blob=>blob.size===15?'blob:layer-mixer-soundbite':'blob:layer-mixer-test';
  Object.defineProperty(mediaPrototype,'src',{
    configurable:true,
    get(){return this._layerMixerTestSource??'';},
    set(value){
      this._layerMixerTestSource=value;
      if(this.tagName==='AUDIO'){
        Object.defineProperty(this,'duration',{configurable:true,value:value==='blob:layer-mixer-soundbite'?30:180});
        setTimeout(()=>this.dispatchEvent(new dom.window.Event('loadedmetadata')),0);
      }
    },
  });
  const instrumental = newSongProject();
  instrumental.title = 'Instrumental bed';
  instrumental.audio = new Blob(['instrumental audio'], { type: 'audio/mpeg' });
  instrumental.audioName = 'instrumental-bed.mp3';
  instrumental.cover = new Blob(['cover'], { type: 'image/png' });
  instrumental.coverName = 'cover.png';
  instrumental.inPlaylist = true;
  const soundbite = newSongProject();
  soundbite.title = 'Soundbite one';
  soundbite.audio = new Blob(['soundbite audio'], { type: 'audio/mpeg' });
  soundbite.audioName = 'soundbite-one.mp3';
  const secondSoundbite = newSongProject();
  secondSoundbite.title = 'Soundbite two';
  secondSoundbite.audio = new Blob(['second soundbite audio'], { type: 'audio/mpeg' });
  secondSoundbite.audioName = 'soundbite-two.mp3';
  const earlierMix = newSongProject();
  earlierMix.title = 'Earlier layered mix';
  earlierMix.audio = new Blob(['previous mix'], { type: 'audio/mpeg' });
  earlierMix.audioName = 'earlier-layered-mix.mp3';
  earlierMix.mixLayerBaseId = instrumental.id;
  earlierMix.mixLayerBaseTitle = instrumental.title;
  earlierMix.mixLayerSourceIds = [soundbite.id];
  earlierMix.mixLayerSourceTitles = [soundbite.title];
  await contentRepository.saveSongs([instrumental, soundbite, secondSoundbite, earlierMix]);

  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
      }));
    });
    await waitFor(() => rootElement.querySelector('[data-testid="layer-mixer"]')
      && rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${soundbite.id}"]`),
    'the shared layered mixer and uploaded soundbite');

    const sections = [...rootElement.querySelector('.content-workspace-layout').children];
    assert.equal(sections[0].getAttribute('aria-label'), 'Workout playlist');
    assert.equal(sections[1].getAttribute('aria-label'), 'Media library and mixer');
    assert.equal(rootElement.querySelector('[data-testid="input-kitt-thought"]'), null, 'the KITT stream is not shown in Content Studio');
    assert.ok(rootElement.querySelector('[data-testid="button-create-layered-mix"]'), 'one shared mixer is available');
    assert.ok(rootElement.querySelector(`[data-testid="button-archive-${soundbite.id}"]`), 'soundbites can be archived');
    assert.equal(rootElement.querySelector(`[data-testid="button-mix-${soundbite.id}"]`), null, 'track cards do not have their own Mix buttons');
    const storedMedia = rootElement.querySelector(`[data-testid="media-size-${instrumental.id}"]`);
    assert.ok(storedMedia, 'the saved track shows its media size');
    assert.ok(storedMedia.textContent.includes('Approx. stored media: 23 B'), 'the approximate total includes audio and cover image bytes');
    assert.ok(storedMedia.textContent.includes('cover.png'), 'each saved media filename is listed with its size');
    assert.ok(storedMedia.textContent.includes('Browser storage overhead may differ.'), 'the estimate explains browser storage overhead');
    assert.ok(rootElement.textContent.includes('Soundbite one'), 'the mixer presents tracks by name');
    assert.ok(rootElement.textContent.includes('Used in: Earlier layered mix'), 'source tracks show which mix used them');

    const instrumentalPicker = rootElement.querySelector('[data-testid="select-layer-instrumental"]');
    const soundbitePicker = rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${soundbite.id}"]`);
    await React.act(async () => {
      instrumentalPicker.value = instrumental.id;
      instrumentalPicker.dispatchEvent(new Event('change', { bubbles: true }));
    });
    assert.ok(rootElement.querySelector('[data-testid="audio-layer-instrumental-preview"]'), 'the selected instrumental can be played while setting clip times');
    await React.act(async () => soundbitePicker.click());
    await waitFor(()=>!rootElement.querySelector('[data-testid="button-create-layered-mix"]').disabled,'the selected soundbite duration to load');
    await React.act(async()=>rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${secondSoundbite.id}"]`).click());
    await waitFor(()=>rootElement.querySelector(`[data-testid="button-play-audition-${secondSoundbite.id}"]`),'the second selected soundbite audition control');
    assert.equal(rootElement.querySelector('[data-testid="button-create-layered-mix"]').disabled, false, 'the mix becomes available after named tracks are selected');
    const startSlider=rootElement.querySelector(`[data-testid="range-layer-start-${soundbite.id}"]`);
    await waitFor(()=>startSlider&&!startSlider.disabled,'the soundbite timing slider to load the instrumental length');
    await React.act(async()=>{
      for(const value of ['20','21','24','26']){
        Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(startSlider,value);
        startSlider.dispatchEvent(new Event('input',{bubbles:true}));
        startSlider.dispatchEvent(new Event('change',{bubbles:true}));
      }
    });
    assert.equal(startSlider.value,'26','the soundbite can be positioned at a chosen point');
    assert.equal(startSlider.parentElement.querySelector('output').textContent,'0:26','the selected start time is shown');
    assert.ok(startSlider.parentElement.parentElement.querySelector('.layer-timing-swatch').style.backgroundColor,'each soundbite slider has a color marker');
    assert.ok(startSlider.style.accentColor,'each soundbite slider is color-coded');
    const trimIn=rootElement.querySelector(`[data-testid="range-layer-trim-in-${soundbite.id}"]`);
    const trimOut=rootElement.querySelector(`[data-testid="range-layer-trim-out-${soundbite.id}"]`);
    await waitFor(()=>trimIn&&!trimIn.disabled&&trimOut&&!trimOut.disabled,'the soundbite trim controls');
    await React.act(async()=>{
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(trimIn,'2.5');
      trimIn.dispatchEvent(new Event('input',{bubbles:true}));
      trimIn.dispatchEvent(new Event('change',{bubbles:true}));
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(trimOut,'20.5');
      trimOut.dispatchEvent(new Event('input',{bubbles:true}));
      trimOut.dispatchEvent(new Event('change',{bubbles:true}));
    });
    await waitFor(()=>rootElement.querySelector(`[data-testid="layer-waveform-${soundbite.id}"]`)||rootElement.querySelector(`[data-testid="layer-waveform-unsupported-${soundbite.id}"]`),'the soundbite waveform to finish loading');
    const waveform=rootElement.querySelector(`[data-testid="layer-waveform-${soundbite.id}"]`);
    assert.ok(waveform,rootElement.querySelector(`[data-testid="layer-waveform-unsupported-${soundbite.id}"]`)?.textContent??'waveform decode did not complete');
    assert.equal(waveform.getAttribute('role'),'img','the waveform has an accessible image description');
    assert.match(waveform.getAttribute('aria-label'),/selected section 2\.5 to 20\.5 seconds/,'the highlighted waveform section matches the trim controls');
    assert.equal(waveform.querySelectorAll('rect').length,145,'the waveform shows its bars and highlighted section');
    const masterAudio=rootElement.querySelector('[data-testid="audio-layer-instrumental-preview"]');
    const biteAudio=rootElement.querySelector(`[data-testid="audio-layer-bite-${soundbite.id}"]`);
    Object.defineProperty(biteAudio,'duration',{configurable:true,value:180});
    await React.act(async()=>{
      masterAudio.currentTime=30;
      await masterAudio.play();
      masterAudio.dispatchEvent(new Event('play'));
    });
    assert.equal(biteAudio.currentTime,6.5,'the soundbite preview starts at the selected trim-in after its placement offset');
    assert.equal(biteAudio.paused,false,'the soundbite is audible after its start point');
    await React.act(async()=>{
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(startSlider,'35');
      startSlider.dispatchEvent(new Event('input',{bubbles:true}));
    });
    assert.equal(biteAudio.paused,true,'moving a soundbite ahead of the playhead stops it until the new start time');
    await React.act(async()=>{masterAudio.pause();masterAudio.dispatchEvent(new Event('pause'));});
    await React.act(async()=>rootElement.querySelector(`[data-testid="button-hear-bite-${soundbite.id}"]`).click());
    assert.equal(masterAudio.currentTime,35,'Hear bite here jumps the music to the chosen clip position');
    assert.equal(biteAudio.currentTime,2.5,'Hear bite here auditions the selected trimmed section from its trim-in');
    assert.equal(biteAudio.paused,false,'the bite plays over the instrumental when auditioned');
    await React.act(async()=>{masterAudio.pause();masterAudio.dispatchEvent(new Event('pause'));});
    const auditionAudio=rootElement.querySelector(`[data-testid="audio-audition-${soundbite.id}"]`);
    const secondAuditionAudio=rootElement.querySelector(`[data-testid="audio-audition-${secondSoundbite.id}"]`);
    assert.ok(auditionAudio?.getAttribute('src'),'the standalone audition uses the saved soundbite as its source');
    assert.notEqual(auditionAudio,biteAudio,'standalone audition uses a different audio element from the layered preview');
    const savedSourceBeforeAudition=(await contentRepository.load()).songs.find(song=>song.id===soundbite.id);
    await React.act(async()=>rootElement.querySelector(`[data-testid="button-play-audition-${soundbite.id}"]`).click());
    assert.equal(auditionAudio.currentTime,2.5,'standalone audition starts at the current trim-in');
    assert.equal(auditionAudio.paused,false,'the trimmed soundbite plays on its own');
    assert.equal(masterAudio.paused,true,'standalone audition does not start the instrumental mix preview');
    assert.equal(biteAudio.paused,true,'standalone audition does not start a layered-preview clip');
    await React.act(async()=>rootElement.querySelector(`[data-testid="button-play-audition-${secondSoundbite.id}"]`).click());
    assert.equal(auditionAudio.paused,true,'auditioning another selected soundbite stops the previous one');
    assert.equal(secondAuditionAudio.paused,false,'the second soundbite can be auditioned independently');
    await React.act(async()=>rootElement.querySelector(`[data-testid="button-stop-audition-${secondSoundbite.id}"]`).click());
    assert.equal(secondAuditionAudio.paused,true,'the active soundbite audition can be stopped');
    await React.act(async()=>rootElement.querySelector(`[data-testid="button-play-audition-${soundbite.id}"]`).click());
    await React.act(async()=>{
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(trimIn,'4');
      trimIn.dispatchEvent(new Event('input',{bubbles:true}));
      trimIn.dispatchEvent(new Event('change',{bubbles:true}));
    });
    assert.equal(auditionAudio.currentTime,4,'changing trim-in during playback moves the audition into the new section');
    await React.act(async()=>{
      auditionAudio.currentTime=20.5;
      auditionAudio.dispatchEvent(new Event('timeupdate'));
    });
    assert.equal(auditionAudio.paused,true,'the standalone audition stops at trim-out');
    assert.equal(rootElement.querySelector(`[data-testid="button-play-audition-${soundbite.id}"]`)?.textContent,'Audition section','the play control returns after the trimmed section ends');
    const savedSourceAfterAudition=(await contentRepository.load()).songs.find(song=>song.id===soundbite.id);
    assert.equal(await savedSourceAfterAudition.audio.text(),await savedSourceBeforeAudition.audio.text(),'auditioning does not change the saved original');
    const typePicker=rootElement.querySelector(`[data-testid="select-track-type-${soundbite.id}"]`);
    await React.act(async()=>{
      typePicker.value='soundbite';
      typePicker.dispatchEvent(new Event('change',{bubbles:true}));
    });
    await waitFor(async()=>(await contentRepository.load()).songs.find(song=>song.id===soundbite.id)?.trackType==='soundbite','the soundbite category to save');
    const soundbiteFilter=rootElement.querySelector('[data-testid="filter-track-type-soundbite"]');
    await React.act(async()=>soundbiteFilter.click());
    assert.ok(rootElement.querySelector(`[data-testid="media-track-${soundbite.id}"]`),'the library category filter shows matching tracks');
    assert.equal(rootElement.querySelector(`[data-testid="media-track-${instrumental.id}"]`),null,'other track types are hidden by the category filter');

    await React.act(async()=>rootElement.querySelector(`[data-testid="button-archive-${soundbite.id}"]`).click());
    await waitFor(async()=>(await contentRepository.load()).songs.find(song=>song.id===soundbite.id)?.archived===true,'the track to move to Archived');
    await React.act(async()=>rootElement.querySelector('[data-testid="button-archived-group"]').click());
    const archivedCard=rootElement.querySelector(`[data-testid="media-track-${soundbite.id}"]`);
    assert.ok(archivedCard.querySelector(`[data-testid="media-size-${soundbite.id}"]`),'archived tracks keep showing their stored media size');
    assert.ok(archivedCard.querySelector(`[data-testid="button-archive-${soundbite.id}"]`).textContent.includes('Restore to tracks'),'the archived track can still be restored');
  } finally {
    await React.act(async () => root.unmount());
    if(mediaSourceDescriptor)Object.defineProperty(mediaPrototype,'src',mediaSourceDescriptor);
    else delete mediaPrototype.src;
    mediaPrototype.play=originalPlay;
    mediaPrototype.pause=originalPause;
    if(originalAudioContext)dom.window.AudioContext=originalAudioContext;
    else delete dom.window.AudioContext;
    if(createObjectURL)URL.createObjectURL=createObjectURL;
    else delete URL.createObjectURL;
    rootElement.replaceChildren();
    await contentRepository.clear();
  }
});

test('soundbite waveform shows loading, ready, empty, and unsupported states',async()=>{
  const {SoundbiteWaveform}=await vite.ssrLoadModule('/src/components/layered-mix-preview.tsx');
  const element=document.getElementById('root');
  const root=createRoot(element);
  const originalAudioContext=dom.window.AudioContext;
  let decodeStarted=false;
  let finishDecode;
  class PendingWaveformAudioContext{
    state='running';
    decodeAudioData(){
      decodeStarted=true;
      return new Promise(resolve=>{finishDecode=resolve;});
    }
    async close(){this.state='closed';}
  }
  dom.window.AudioContext=PendingWaveformAudioContext;
  const props={id:'wave-test',blob:new Blob(['audio'],{type:'audio/mpeg'}),duration:12,trimStart:2,trimEnd:8,color:'#367a67',title:'Test bite'};
  try{
    await React.act(async()=>root.render(React.createElement(SoundbiteWaveform,props)));
    await waitFor(()=>decodeStarted&&element.querySelector('[data-testid="layer-waveform-loading-wave-test"]'),'waveform decoding to remain visible while pending');
    await React.act(async()=>finishDecode({length:1440,numberOfChannels:1,getChannelData:()=>new Float32Array(1440).fill(0.4)}));
    const ready=element.querySelector('[data-testid="layer-waveform-wave-test"]');
    assert.ok(ready,'decoded audio renders a waveform');
    assert.match(ready.getAttribute('aria-label'),/selected section 2\.0 to 8\.0 seconds/,'the selected trim segment is identified accessibly');

    await React.act(async()=>root.render(React.createElement(SoundbiteWaveform,{...props,id:'empty-wave',blob:new Blob([])})));
    assert.ok(element.querySelector('[data-testid="layer-waveform-empty-empty-wave"]'),'empty audio gets a specific empty state');

    await React.act(async()=>root.render(React.createElement(SoundbiteWaveform,{...props,id:'video-wave',blob:new Blob(['video'],{type:'video/mp4'})})));
    assert.ok(element.querySelector('[data-testid="layer-waveform-unsupported-video-wave"]'),'video audio without an extracted track gets an unsupported state');

    delete dom.window.AudioContext;
    await React.act(async()=>root.render(React.createElement(SoundbiteWaveform,{...props,id:'no-context-wave'})));
    assert.ok(element.querySelector('[data-testid="layer-waveform-unsupported-no-context-wave"]'),'unsupported browsers explain why the waveform is unavailable');

    class FailedWaveformAudioContext{
      state='running';
      async decodeAudioData(){throw new Error('unsupported codec');}
      async close(){this.state='closed';}
    }
    dom.window.AudioContext=FailedWaveformAudioContext;
    await React.act(async()=>root.render(React.createElement(SoundbiteWaveform,{...props,id:'decode-error-wave'})));
    await waitFor(()=>element.querySelector('[data-testid="layer-waveform-unsupported-decode-error-wave"]'),'an unsupported audio codec to show its fallback');
  }finally{
    await React.act(async()=>root.unmount());
    if(originalAudioContext)dom.window.AudioContext=originalAudioContext;
    else delete dom.window.AudioContext;
    element.replaceChildren();
  }
});

test('Content Studio sorts active and archived tracks by stored media size', async()=>{
  await contentRepository.clear();
  const makeTrack=(title,bytes,archived=false)=>{
    const song=newSongProject();
    song.title=title;
    song.album=archived?'Archived collection':'Active collection';
    song.archived=archived;
    if(bytes!==null){
      song.audio=new Blob(['x'.repeat(bytes)],{type:'audio/mpeg'});
      song.audioName=`${title.toLowerCase().replace(/\s+/g,'-')}.mp3`;
    }
    return song;
  };
  const activeSongs=[
    makeTrack('Active largest',20),
    makeTrack('Active tie first',5),
    makeTrack('Active no media',null),
    makeTrack('Active tie second',5),
  ];
  const archivedSongs=[
    makeTrack('Archived largest',40,true),
    makeTrack('Archived tie first',3,true),
    makeTrack('Archived no media',null,true),
    makeTrack('Archived tie second',3,true),
  ];
  await contentRepository.saveSongs([...activeSongs,...archivedSongs]);
  const rootElement=document.getElementById('root');
  const root=createRoot(rootElement);
  try{
    await React.act(async()=>{
      root.render(React.createElement(ContentStudio,{workspace:{},onOpenSource:()=>{},notify:()=>{}}));
    });
    await waitFor(()=>rootElement.querySelector('[data-testid="select-track-size-sort"]'),'the track-size sort control');
    await React.act(async()=>rootElement.querySelector('[data-testid="button-album-group-0"]').click());
    await React.act(async()=>rootElement.querySelector('[data-testid="button-archived-group"]').click());
    const activeList=rootElement.querySelector('[data-testid="album-group-0"] .media-track-list');
    const archivedList=rootElement.querySelector('#archived-track-list');
    const titles=list=>[...list.querySelectorAll('.media-track-card .media-track-heading strong')].map(node=>node.textContent);
    const initialActive=titles(activeList);
    const initialArchived=titles(archivedList);
    const activeTies=initialActive.filter(title=>title.includes('tie'));
    const archivedTies=initialArchived.filter(title=>title.includes('tie'));
    const sort=rootElement.querySelector('[data-testid="select-track-size-sort"]');

    await React.act(async()=>{
      sort.value='largest';
      sort.dispatchEvent(new Event('change',{bubbles:true}));
    });
    assert.deepEqual(titles(activeList),['Active largest',...activeTies,'Active no media'],'largest-first sorting keeps equal sizes stable and puts tracks without media last');
    assert.deepEqual(titles(archivedList),['Archived largest',...archivedTies,'Archived no media'],'archived tracks use the same largest-first order independently');
    const noMediaCard=[...activeList.querySelectorAll('.media-track-card')].find(card=>card.querySelector('.media-track-heading strong')?.textContent==='Active no media');
    assert.ok(noMediaCard?.querySelector('[data-testid^="media-size-none-"]')?.textContent.includes('No stored media'),'tracks without saved media are explicitly identified');

    await React.act(async()=>{
      sort.value='smallest';
      sort.dispatchEvent(new Event('change',{bubbles:true}));
    });
    assert.deepEqual(titles(activeList),[...activeTies,'Active largest','Active no media'],'smallest-first sorting retains equal-size order and keeps media-free tracks easy to find');
    assert.deepEqual(titles(archivedList),[...archivedTies,'Archived largest','Archived no media'],'archived tracks sort smallest-first within their group');
  }finally{
    await React.act(async()=>root.unmount());
    rootElement.replaceChildren();
    await contentRepository.clear();
  }
});

test('Content Studio confirms permanent track deletion and warns about saved mixes', async()=>{
  await contentRepository.clear();
  const source=newSongProject();
  source.title='Soundbite to remove';
  source.audio=new Blob(['original bite'],{type:'audio/mpeg'});
  source.audioName='soundbite-to-remove.mp3';
  source.album='Draft album';
  source.inPlaylist=true;
  source.published=true;
  const mix=newSongProject();
  mix.title='Saved layered mix';
  mix.audio=new Blob(['rendered mix'],{type:'audio/mpeg'});
  mix.audioName='saved-layered-mix.mp3';
  mix.mixLayerSourceIds=[source.id];
  mix.mixLayerSourceTitles=[source.title];
  await contentRepository.saveSongs([source,mix]);

  const rootElement=document.getElementById('root');
  const root=createRoot(rootElement);
  const originalConfirm=window.confirm;
  const confirmationMessages=[];
  const notices=[];
  window.confirm=message=>{
    confirmationMessages.push(String(message));
    return confirmationMessages.length>1;
  };
  const renderStudio=async()=>React.act(async()=>root.render(React.createElement(ContentStudio,{
    workspace:{},
    onOpenSource:()=>{},
    notify:message=>notices.push(message),
  })));
  try{
    await renderStudio();
    await waitFor(()=>rootElement.querySelector(`[data-testid="button-delete-track-${source.id}"]`),'the per-track delete button');
    const deleteButton=rootElement.querySelector(`[data-testid="button-delete-track-${source.id}"]`);
    const publishButton=rootElement.querySelector(`[data-testid="button-publish-${source.id}"]`);
    assert.equal(publishButton.nextElementSibling,deleteButton,'Delete sits beside Publish');
    await React.act(async()=>deleteButton.click());
    assert.ok((await contentRepository.load()).songs.some(song=>song.id===source.id),'canceling the confirmation keeps the source');
    assert.match(confirmationMessages[0],/cannot be undone/i,'the confirmation warns that this deletion is permanent');
    assert.match(confirmationMessages[0],/Saved layered mix/,'the confirmation names the mix that depends on this source');
    assert.match(confirmationMessages[0],/workout playlist/,'the confirmation explains its playlist removal');

    await React.act(async()=>{
      rootElement.querySelector(`[data-testid="button-delete-track-${source.id}"]`).click();
      const deadline=Date.now()+3000;
      while(Date.now()<deadline&&(await contentRepository.load()).songs.some(song=>song.id===source.id)){
        await new Promise(resolve=>setTimeout(resolve,10));
      }
    });
    await waitFor(()=>rootElement.querySelector(`[data-testid="media-track-${source.id}"]`)===null,'the confirmed source deletion to leave the library');
    assert.equal(rootElement.querySelector(`[data-testid="media-track-${source.id}"]`),null,'the deleted card leaves the library');
    const remainingSongs=(await contentRepository.load()).songs;
    const savedMix=remainingSongs.find(song=>song.id===mix.id);
    assert.ok(savedMix,'the saved mix remains available');
    assert.deepEqual(savedMix.mixLayerSourceIds,[source.id],'the existing mix provenance is not rewritten');
    assert.ok(notices.some(message=>message.includes('Deleted “Soundbite to remove”')),'the user sees a deletion result');
  }finally{
    window.confirm=originalConfirm;
    await React.act(async()=>root.unmount());
    rootElement.replaceChildren();
    await contentRepository.clear();
  }
});

test('Content Studio confirms media removal and refreshes sizes without deleting track details', async()=>{
  await contentRepository.clear();
  const song=newSongProject();
  song.title='Keep this track';
  song.lyrics='Keep these lyrics';
  song.album='Keep this album';
  song.audio=new Blob(['saved audio'],{type:'audio/mpeg'});
  song.audioName='saved.mp3';
  song.mixedAudio=new Blob(['mixed audio'],{type:'audio/mpeg'});
  song.mixedAudioName='mixed.mp3';
  song.sourceAudio=new Blob(['source audio'],{type:'audio/mpeg'});
  song.sourceAudioName='source.mp3';
  song.cover=new Blob(['cover image'],{type:'image/png'});
  song.coverName='cover.png';
  song.inPlaylist=true;
  song.published=true;
  await contentRepository.saveSong(song);

  const rootElement=document.getElementById('root');
  const root=createRoot(rootElement);
  const originalConfirm=window.confirm;
  const confirmationMessages=[];
  const confirmationResponses=[false,true,true];
  const notices=[];
  window.confirm=message=>{
    confirmationMessages.push(String(message));
    return confirmationResponses.shift()??true;
  };
  try{
    await React.act(async()=>root.render(React.createElement(ContentStudio,{
      workspace:{},
      onOpenSource:()=>{},
      notify:message=>notices.push(message),
    })));
    await waitFor(()=>rootElement.querySelector(`[data-testid="button-remove-audio-${song.id}"]`),'the remove-audio action');
    const audioButton=rootElement.querySelector(`[data-testid="button-remove-audio-${song.id}"]`);
    await React.act(async()=>audioButton.click());
    assert.ok((await contentRepository.load()).songs.some(item=>item.id===song.id),'canceling audio removal keeps the track');
    assert.match(confirmationMessages[0],/workout playlist/i,'audio confirmation explains playlist playback will stop');
    assert.match(confirmationMessages[0],/content stream/i,'audio confirmation explains published playback will be removed');

    await React.act(async()=>audioButton.click());
    await waitFor(async()=>{
      const saved=(await contentRepository.load()).songs.find(item=>item.id===song.id);
      return saved&&!saved.audio&&!saved.mixedAudio&&!saved.sourceAudio&&!saved.published&&!saved.inPlaylist;
    },'audio files and unusable placements to be removed');
    const audioRemovedCard=rootElement.querySelector(`[data-testid="media-track-${song.id}"]`);
    assert.ok(audioRemovedCard,'the track card remains after audio removal');
    assert.ok(audioRemovedCard.textContent.includes('Keep this album'),'the album organization remains visible');
    assert.ok(!audioRemovedCard.querySelector(`[data-testid="button-remove-audio-${song.id}"]`),'the remove-audio action disappears');
    const sizeAfterAudioRemoval=audioRemovedCard.querySelector(`[data-testid="media-size-${song.id}"]`);
    assert.ok(sizeAfterAudioRemoval,'remaining cover size is still displayed');
    assert.ok(sizeAfterAudioRemoval.textContent.includes('cover.png'),'the size display reflects the remaining cover');

    await React.act(async()=>audioRemovedCard.querySelector(`[data-testid="button-remove-cover-${song.id}"]`).click());
    assert.match(confirmationMessages[2],/cover image/i,'cover removal has its own clear confirmation');
    await waitFor(async()=>(await contentRepository.load()).songs.find(item=>item.id===song.id)?.cover===null,'the cover image to be removed');
    await waitFor(()=>!rootElement.querySelector(`[data-testid="media-size-${song.id}"]`),'the media size summary to refresh after the final file is removed');
    const saved=(await contentRepository.load()).songs.find(item=>item.id===song.id);
    assert.ok(saved,'the track record remains');
    assert.equal(saved?.title,song.title);
    assert.equal(saved?.lyrics,song.lyrics);
    assert.equal(saved?.album,song.album);
    assert.ok(notices.some(message=>message.includes('Saved audio files removed')),'audio removal reports its result');
    assert.ok(notices.some(message=>message.includes('Cover image removed')),'cover removal reports its result');
  }finally{
    window.confirm=originalConfirm;
    await React.act(async()=>root.unmount());
    rootElement.replaceChildren();
    await contentRepository.clear();
  }
});

test('layered mix preview stays temporary until explicitly saved', async()=>{
  await contentRepository.clear();
  const mediaPrototype=dom.window.HTMLMediaElement.prototype;
  const mediaSourceDescriptor=Object.getOwnPropertyDescriptor(mediaPrototype,'src');
  const originalPlay=mediaPrototype.play;
  const originalPause=mediaPrototype.pause;
  const createObjectURL=URL.createObjectURL;
  const originalSaveSongs=contentRepository.saveSongs;
  const generatedMix=new Blob(['temporary rendered mix'],{type:'audio/mpeg'});
  let renderOptions;
  let renderCalls=0;
  const saveAttempts=[];
  let failFirstMixSave=true;
  URL.createObjectURL=()=>`blob:temporary-layer-mix`;
  mediaPrototype.play=function(){Object.defineProperty(this,'paused',{configurable:true,value:false});return Promise.resolve();};
  mediaPrototype.pause=function(){Object.defineProperty(this,'paused',{configurable:true,value:true});};
  Object.defineProperty(mediaPrototype,'src',{
    configurable:true,
    get(){return this._temporaryMixTestSource??'';},
    set(value){
      this._temporaryMixTestSource=value;
      if(this.tagName==='AUDIO'){
        Object.defineProperty(this,'duration',{configurable:true,value:180});
        setTimeout(()=>this.dispatchEvent(new dom.window.Event('loadedmetadata')),0);
      }
    },
  });

  const instrumental=newSongProject();
  instrumental.title='Preview instrumental';
  instrumental.audio=new Blob(['instrumental'],{type:'audio/mpeg'});
  instrumental.audioName='instrumental.mp3';
  instrumental.inPlaylist=true;
  const soundbite=newSongProject();
  soundbite.title='Preview soundbite';
  soundbite.audio=new Blob(['soundbite'],{type:'audio/mpeg'});
  soundbite.audioName='soundbite.mp3';
  const secondSoundbite=newSongProject();
  secondSoundbite.title='Second preview soundbite';
  secondSoundbite.audio=new Blob(['second soundbite'],{type:'audio/mpeg'});
  secondSoundbite.audioName='second-soundbite.mp3';
  await contentRepository.saveSongs([instrumental,soundbite,secondSoundbite]);

  const rootElement=document.getElementById('root');
  const root=createRoot(rootElement);
  try{
    await React.act(async()=>root.render(React.createElement(ContentStudio,{
      workspace:{},onOpenSource:()=>{},notify:()=>{},
      renderMix:async(_instrumental,_soundbites,options)=>{
         renderCalls+=1;
        renderOptions=options;
        return generatedMix;
      },
    })));
    await waitFor(()=>rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${soundbite.id}"]`)&&rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${secondSoundbite.id}"]`),'the uploaded soundbites');
    const instrumentalPicker=rootElement.querySelector('[data-testid="select-layer-instrumental"]');
    await React.act(async()=>{
      instrumentalPicker.value=instrumental.id;
      instrumentalPicker.dispatchEvent(new Event('change',{bubbles:true}));
    });
    await React.act(async()=>{
      rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${soundbite.id}"]`).click();
      rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${secondSoundbite.id}"]`).click();
    });
    const startSlider=rootElement.querySelector(`[data-testid="range-layer-start-${soundbite.id}"]`);
    await waitFor(()=>startSlider&&!startSlider.disabled,'the soundbite timing control');
    const trimIn=rootElement.querySelector(`[data-testid="range-layer-trim-in-${soundbite.id}"]`);
    const trimOut=rootElement.querySelector(`[data-testid="range-layer-trim-out-${soundbite.id}"]`);
    await waitFor(()=>trimIn&&!trimIn.disabled&&trimOut&&!trimOut.disabled,'the soundbite trim controls');
    const setRange=(selector,value)=>Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(selector,String(value));
    await React.act(async()=>{
      setRange(startSlider,26);
      startSlider.dispatchEvent(new Event('input',{bubbles:true}));
      startSlider.dispatchEvent(new Event('change',{bubbles:true}));
      setRange(trimIn,3.5);
      trimIn.dispatchEvent(new Event('input',{bubbles:true}));
      trimIn.dispatchEvent(new Event('change',{bubbles:true}));
      setRange(trimOut,23.5);
      trimOut.dispatchEvent(new Event('input',{bubbles:true}));
      trimOut.dispatchEvent(new Event('change',{bubbles:true}));
      const instrumentalLevel=rootElement.querySelector('[data-testid="range-instrumental-volume"]');
      setRange(instrumentalLevel,0.35);
      instrumentalLevel.dispatchEvent(new Event('input',{bubbles:true}));
      instrumentalLevel.dispatchEvent(new Event('change',{bubbles:true}));
      const soundbiteLevel=rootElement.querySelector(`[data-testid="range-layer-volume-${soundbite.id}"]`);
      setRange(soundbiteLevel,0.6);
      soundbiteLevel.dispatchEvent(new Event('input',{bubbles:true}));
      soundbiteLevel.dispatchEvent(new Event('change',{bubbles:true}));
      const secondSoundbiteLevel=rootElement.querySelector(`[data-testid="range-layer-volume-${secondSoundbite.id}"]`);
      setRange(secondSoundbiteLevel,0.3);
      secondSoundbiteLevel.dispatchEvent(new Event('input',{bubbles:true}));
      secondSoundbiteLevel.dispatchEvent(new Event('change',{bubbles:true}));
      const livePreview=rootElement.querySelector('[data-testid="audio-layer-instrumental-preview"]');
      Object.defineProperty(livePreview,'paused',{configurable:true,value:false});
      livePreview.dispatchEvent(new Event('play'));
    });
    assert.equal(rootElement.querySelector(`[data-testid="audio-layer-bite-${soundbite.id}"]`).volume,0.6,'the live preview applies the first clip level');
    assert.equal(rootElement.querySelector(`[data-testid="audio-layer-bite-${secondSoundbite.id}"]`).volume,0.3,'the live preview applies the second clip level independently');
    await waitFor(async()=>{
      const draft=await contentRepository.loadMixerDraft();
      return draft.soundbiteTrimStartSeconds[soundbite.id]===3.5&&draft.soundbiteTrimEndSeconds[soundbite.id]===23.5;
    },'the selected soundbite trims to save in the mixer draft');

    await React.act(async()=>rootElement.querySelector('[data-testid="button-create-layered-mix"]').click());
    await waitFor(()=>rootElement.querySelector('[data-testid="button-save-layered-mix"]'),'the temporary preview save action');
    assert.equal(renderOptions.instrumentalVolume,0.35,'the preview uses the adjusted instrumental level');
    assert.equal(renderOptions.soundbiteVolume,0.8,'older renderers retain a compatible fallback level');
    assert.deepEqual(renderOptions.soundbiteVolumes,[0.6,0.3],'the MP3 render uses each adjusted clip level');
    assert.deepEqual(renderOptions.soundbiteStartSeconds,[26,0],'the preview uses each selected clip placement');
    assert.deepEqual(renderOptions.soundbiteTrimStartSeconds,[3.5,0],'the MP3 render uses each soundbite trim-in');
    assert.deepEqual(renderOptions.soundbiteTrimEndSeconds,[23.5,0],'the MP3 render uses each soundbite trim-out');
    assert.ok(rootElement.textContent.includes('Temporary full-track preview'));
    assert.ok(rootElement.textContent.includes('has not been saved or added to the workout playlist'));
    assert.equal(rootElement.querySelector('[data-testid="button-download-layered-mix"]'),null,'an unsaved preview is not presented as a saved download');
    let savedSongs=(await contentRepository.load()).songs;
    assert.equal(savedSongs.length,3,'rendering a preview does not create a library track');
    assert.equal(savedSongs.find(song=>song.id===soundbite.id).archived,false,'rendering a preview does not archive source clips');
    assert.equal(savedSongs.find(song=>song.id===secondSoundbite.id).archived,false,'rendering a preview does not archive source clips');

    contentRepository.saveSongs=async songs=>{
      saveAttempts.push(songs);
      if(failFirstMixSave){
        failFirstMixSave=false;
        throw new Error('simulated local save failure');
      }
      return originalSaveSongs(songs);
    };
    await React.act(async()=>rootElement.querySelector('[data-testid="button-save-layered-mix"]').click());
    await waitFor(()=>rootElement.querySelector('[data-testid="layer-mixer-feedback"]')?.textContent.includes('simulated local save failure'),'the failed mix save to be reported');
    assert.ok(rootElement.querySelector('[data-testid="audio-rendered-mix-preview"]'),'the rendered audio player remains available after a failed save');
    assert.equal(rootElement.querySelector('[data-testid="audio-rendered-mix-preview"]').getAttribute('src'),'blob:temporary-layer-mix','the failed save keeps the same playable preview URL');
    assert.ok(rootElement.querySelector('[data-testid="button-save-layered-mix"]'),'the save action remains available after failure');
    assert.equal(rootElement.querySelector('[data-testid="button-save-layered-mix"]').disabled,false,'the save action is re-enabled for retry');
    savedSongs=(await contentRepository.load()).songs;
    assert.equal(savedSongs.length,3,'a failed save does not create a partial mix');
    assert.equal(savedSongs.find(song=>song.id===soundbite.id).archived,false,'a failed save leaves the first source track unchanged');
    assert.equal(savedSongs.find(song=>song.id===secondSoundbite.id).archived,false,'a failed save leaves the second source track unchanged');
    assert.equal(await savedSongs.find(song=>song.id===soundbite.id).audio.text(),'soundbite','a failed save preserves the first source audio');
    assert.equal(await savedSongs.find(song=>song.id===secondSoundbite.id).audio.text(),'second soundbite','a failed save preserves the second source audio');
    assert.equal(renderCalls,1,'saving failure does not rerender the mix');

    await React.act(async()=>rootElement.querySelector('[data-testid="button-save-layered-mix"]').click());
    await waitFor(async()=>{
      const result=await contentRepository.load();
      const audioContents=await Promise.all(result.songs.map(song=>song.audio?.text()));
      return result.songs.length===4&&audioContents.includes('temporary rendered mix');
    },'the saved rendered mix');
    assert.equal(saveAttempts.length,2,'the same save action can be retried');
    assert.equal(saveAttempts[0][0].audio,generatedMix,'the first save uses the rendered preview blob');
    assert.equal(saveAttempts[1][0].audio,generatedMix,'retry saves the exact same rendered preview blob');
    assert.equal(renderCalls,1,'retrying the save does not render the mix again');
    savedSongs=(await contentRepository.load()).songs;
    let savedMix=null;
    for(const song of savedSongs)if(await song.audio?.text()==='temporary rendered mix')savedMix=song;
    assert.ok(savedMix,'the saved library track contains the exact temporary preview audio');
    assert.equal(savedMix.inPlaylist,false,'saving the mix does not add it to the workout playlist');
    assert.equal(savedMix.mixLayerBaseId,instrumental.id);
    assert.deepEqual(savedMix.mixLayerSourceIds,[soundbite.id,secondSoundbite.id]);
    assert.deepEqual(savedMix.mixLayerStartSeconds,[26,0]);
    assert.deepEqual(savedMix.mixLayerTrimStartSeconds,[3.5,0]);
    assert.deepEqual(savedMix.mixLayerTrimEndSeconds,[23.5,0]);
    assert.ok(savedMix.mixInstructions.includes('uses 0:03.5–0:23.5'),'the saved mix retains a readable summary of the trim range');
    assert.deepEqual(savedMix.mixLayerVolumes,[0.6,0.3]);
    assert.equal(savedMix.mixInstrumentalVolume,0.35);
    assert.equal(savedMix.mixSoundbiteVolume,0.45);
    assert.equal(savedSongs.find(song=>song.id===soundbite.id).archived,true,'source clips are archived only after saving');
    assert.equal(savedSongs.find(song=>song.id===secondSoundbite.id).archived,true,'source clips are archived only after saving');
    assert.equal(await savedSongs.find(song=>song.id===soundbite.id).audio.text(),'soundbite','mixing leaves the original soundbite audio unchanged');
    assert.equal(await savedSongs.find(song=>song.id===secondSoundbite.id).audio.text(),'second soundbite','mixing leaves each original soundbite unchanged');
    assert.ok(rootElement.querySelector('[data-testid="button-download-layered-mix"]'),'the saved mix becomes explicitly downloadable');
    assert.equal(rootElement.querySelector('[data-testid="button-save-layered-mix"]'),null);
  }finally{
    contentRepository.saveSongs=originalSaveSongs;
    await React.act(async()=>root.unmount());
    if(mediaSourceDescriptor)Object.defineProperty(mediaPrototype,'src',mediaSourceDescriptor);
    else delete mediaPrototype.src;
    mediaPrototype.play=originalPlay;
    mediaPrototype.pause=originalPause;
    if(createObjectURL)URL.createObjectURL=createObjectURL;
    else delete URL.createObjectURL;
    rootElement.replaceChildren();
    await contentRepository.clear();
  }
});

test('reloaded Content Studio can select archived soundbites by name for another mix', async()=>{
  await contentRepository.clear();
  const mediaPrototype=dom.window.HTMLMediaElement.prototype;
  const mediaSourceDescriptor=Object.getOwnPropertyDescriptor(mediaPrototype,'src');
  const originalPause=mediaPrototype.pause;
  const originalCreateObjectURL=URL.createObjectURL;
  URL.createObjectURL=()=>`blob:archived-source-remix`;
  mediaPrototype.pause=function(){Object.defineProperty(this,'paused',{configurable:true,value:true});};
  Object.defineProperty(mediaPrototype,'src',{
    configurable:true,
    get(){return this._archivedRemixTestSource??'';},
    set(value){
      this._archivedRemixTestSource=value;
      if(this.tagName==='AUDIO'){
        Object.defineProperty(this,'duration',{configurable:true,value:180});
        setTimeout(()=>this.dispatchEvent(new dom.window.Event('loadedmetadata')),0);
      }
    },
  });

  const instrumental=newSongProject();
  instrumental.id='archived-remix-instrumental';
  instrumental.title='Headwaters instrumental';
  instrumental.trackType='instrumental';
  instrumental.audio=new Blob(['headwaters instrumental'],{type:'audio/mpeg'});
  instrumental.audioName='headwaters.mp3';
  const firstBite=newSongProject();
  firstBite.id='archived-remix-bite-one';
  firstBite.title='A River Remembers';
  firstBite.trackType='soundbite';
  firstBite.audio=new Blob(['river remembers audio'],{type:'audio/mpeg'});
  firstBite.audioName='river-remembers.mp3';
  firstBite.archived=true;
  const secondBite=newSongProject();
  secondBite.id='archived-remix-bite-two';
  secondBite.title='The Water Returns';
  secondBite.trackType='soundbite';
  secondBite.audio=new Blob(['water returns audio'],{type:'audio/mpeg'});
  secondBite.audioName='water-returns.mp3';
  secondBite.archived=true;
  const earlierMix=newSongProject();
  earlierMix.id='archived-remix-earlier-mix';
  earlierMix.title='Headwaters instrumental + 2 soundbites';
  earlierMix.audio=new Blob(['earlier rendered mix'],{type:'audio/mpeg'});
  earlierMix.audioName='earlier-mix.mp3';
  earlierMix.mixLayerBaseId=instrumental.id;
  earlierMix.mixLayerBaseTitle=instrumental.title;
  earlierMix.mixLayerSourceIds=[firstBite.id,secondBite.id];
  earlierMix.mixLayerSourceTitles=[firstBite.title,secondBite.title];
  await contentRepository.saveSongs([instrumental,firstBite,secondBite,earlierMix]);

  const afterReload=await contentRepository.load();
  assert.equal(afterReload.songs.find(song=>song.id===firstBite.id).archived,true);
  assert.equal(afterReload.songs.find(song=>song.id===secondBite.id).archived,true);
  const renderInputs=[];
  const generatedMix=new Blob(['second rendered mix'],{type:'audio/mpeg'});
  const rootElement=document.getElementById('root');
  const root=createRoot(rootElement);
  try{
    await React.act(async()=>root.render(React.createElement(ContentStudio,{
      workspace:{},onOpenSource:()=>{},notify:()=>{},
      renderMix:async(base,clips,options)=>{
        renderInputs.push({
          base:await base.text(),
          clips:await Promise.all(clips.map(clip=>clip.text())),
          options,
        });
        return generatedMix;
      },
    })));
    await waitFor(
      ()=>rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${firstBite.id}"]`)
        &&rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${secondBite.id}"]`),
      'archived soundbites to appear in the reloaded mixer',
    );

    const selectArchivedByName=async(title)=>{
      const label=[...rootElement.querySelectorAll('.layer-mixer-pick')]
        .find(option=>option.textContent.includes(title));
      assert.ok(label,`${title} is listed by name in the mixer`);
      assert.ok(label.textContent.includes('Archived'),`${title} is marked archived in the mixer`);
      await React.act(async()=>label.querySelector('input').click());
    };
    const instrumentalPicker=rootElement.querySelector('[data-testid="select-layer-instrumental"]');
    await React.act(async()=>{
      instrumentalPicker.value=instrumental.id;
      instrumentalPicker.dispatchEvent(new Event('change',{bubbles:true}));
    });
    await selectArchivedByName(firstBite.title);
    await selectArchivedByName(secondBite.title);
    assert.equal(rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${firstBite.id}"]`).checked,true);
    assert.equal(rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${secondBite.id}"]`).checked,true);

    await React.act(async()=>rootElement.querySelector('[data-testid="button-create-layered-mix"]').click());
    await waitFor(()=>rootElement.querySelector('[data-testid="button-save-layered-mix"]'),'the second mix preview');
    assert.equal(renderInputs.length,1,'the selected archived clips are rendered together once');
    assert.equal(renderInputs[0].base,'headwaters instrumental');
    assert.deepEqual(renderInputs[0].clips,['river remembers audio','water returns audio']);

    await React.act(async()=>rootElement.querySelector('[data-testid="button-save-layered-mix"]').click());
    await waitFor(async()=>{
      const saved=(await contentRepository.load()).songs;
      for(const song of saved)if(await song.audio?.text()==='second rendered mix')return true;
      return false;
    },'the second mix to save');

    const savedSongs=(await contentRepository.load()).songs;
    let savedMix=null;
    for(const song of savedSongs)if(song.id!==earlierMix.id&&await song.audio?.text()==='second rendered mix')savedMix=song;
    assert.ok(savedMix,'the second mix is saved as its own track');
    assert.deepEqual(savedMix.mixLayerSourceIds,[firstBite.id,secondBite.id]);
    assert.deepEqual(savedMix.mixLayerSourceTitles,[firstBite.title,secondBite.title]);
    assert.equal(savedMix.mixLayerBaseId,instrumental.id);
    assert.equal(await savedMix.audio.text(),'second rendered mix');
    assert.equal(savedSongs.find(song=>song.id===firstBite.id).archived,true);
    assert.equal(savedSongs.find(song=>song.id===secondBite.id).archived,true);
  }finally{
    await React.act(async()=>root.unmount());
    if(mediaSourceDescriptor)Object.defineProperty(mediaPrototype,'src',mediaSourceDescriptor);
    else delete mediaPrototype.src;
    mediaPrototype.pause=originalPause;
    if(originalCreateObjectURL)URL.createObjectURL=originalCreateObjectURL;
    else delete URL.createObjectURL;
    rootElement.replaceChildren();
    await contentRepository.clear();
  }
});

test('layered mix edits remove old previews and rerender the current selections', async()=>{
  await contentRepository.clear();
  const mediaPrototype=dom.window.HTMLMediaElement.prototype;
  const mediaSourceDescriptor=Object.getOwnPropertyDescriptor(mediaPrototype,'src');
  const originalPause=mediaPrototype.pause;
  const createObjectURL=URL.createObjectURL;
  mediaPrototype.pause=function(){Object.defineProperty(this,'paused',{configurable:true,value:true});};
  URL.createObjectURL=()=>`blob:stale-layer-mix-test`;
  Object.defineProperty(mediaPrototype,'src',{
    configurable:true,
    get(){return this._staleLayerMixTestSource??'';},
    set(value){
      this._staleLayerMixTestSource=value;
      if(this.tagName==='AUDIO'){
        Object.defineProperty(this,'duration',{configurable:true,value:180});
        setTimeout(()=>this.dispatchEvent(new dom.window.Event('loadedmetadata')),0);
      }
    },
  });

  const instrumental=newSongProject();
  instrumental.title='First instrumental';
  instrumental.audio=new Blob(['first instrumental'],{type:'audio/mpeg'});
  instrumental.audioName='first-instrumental.mp3';
  const replacementInstrumental=newSongProject();
  replacementInstrumental.title='Replacement instrumental';
  replacementInstrumental.audio=new Blob(['replacement instrumental'],{type:'audio/mpeg'});
  replacementInstrumental.audioName='replacement-instrumental.mp3';
  const soundbite=newSongProject();
  soundbite.title='First soundbite';
  soundbite.audio=new Blob(['first soundbite'],{type:'audio/mpeg'});
  soundbite.audioName='first-soundbite.mp3';
  const replacementSoundbite=newSongProject();
  replacementSoundbite.title='Replacement soundbite';
  replacementSoundbite.audio=new Blob(['replacement soundbite'],{type:'audio/mpeg'});
  replacementSoundbite.audioName='replacement-soundbite.mp3';
  await contentRepository.saveSongs([instrumental,replacementInstrumental,soundbite,replacementSoundbite]);

  const renders=[];
  const rootElement=document.getElementById('root');
  const root=createRoot(rootElement);
  try{
    await React.act(async()=>root.render(React.createElement(ContentStudio,{
      workspace:{},onOpenSource:()=>{},notify:()=>{},
      renderMix:async(base,clips,options)=>{
        renders.push({
          base:await base.text(),
          clips:await Promise.all(clips.map(clip=>clip.text())),
          options:{...options,soundbiteVolumes:[...options.soundbiteVolumes],soundbiteStartSeconds:[...options.soundbiteStartSeconds]},
        });
        return new Blob([`rendered mix ${renders.length}`],{type:'audio/mpeg'});
      },
    })));
    await waitFor(
      ()=>rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${soundbite.id}"]`)
        &&rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${replacementSoundbite.id}"]`),
      'the mixer source tracks',
    );

    const instrumentalPicker=rootElement.querySelector('[data-testid="select-layer-instrumental"]');
    await React.act(async()=>{
      instrumentalPicker.value=instrumental.id;
      instrumentalPicker.dispatchEvent(new Event('change',{bubbles:true}));
    });
    await React.act(async()=>rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${soundbite.id}"]`).click());
    const startSlider=rootElement.querySelector(`[data-testid="range-layer-start-${soundbite.id}"]`);
    await waitFor(()=>startSlider&&!startSlider.disabled,'the clip timing control');

    const setRange=(input,value)=>{
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(input,String(value));
      input.dispatchEvent(new Event('input',{bubbles:true}));
      input.dispatchEvent(new Event('change',{bubbles:true}));
    };
    const renderPreview=async()=>{
      await React.act(async()=>rootElement.querySelector('[data-testid="button-create-layered-mix"]').click());
      await waitFor(()=>rootElement.querySelector('[data-testid="button-save-layered-mix"]'),'the latest temporary preview');
    };

    await renderPreview();
    assert.equal(rootElement.querySelector('[data-testid="button-save-layered-mix"]').disabled,false);
    await React.act(async()=>{
      setRange(startSlider,37);
      setRange(rootElement.querySelector(`[data-testid="range-layer-volume-${soundbite.id}"]`),0.55);
      setRange(rootElement.querySelector('[data-testid="range-instrumental-volume"]'),0.65);
    });
    assert.equal(rootElement.querySelector('[data-testid="rendered-mix-preview"]'),null,'changing timing or levels removes the old rendered preview');
    assert.equal(rootElement.querySelector('[data-testid="button-save-layered-mix"]'),null,'old rendered audio cannot be saved after an edit');

    await renderPreview();
    assert.deepEqual(renders[1].options.soundbiteStartSeconds,[37],'the new preview uses the edited clip start');
    assert.deepEqual(renders[1].options.soundbiteVolumes,[0.55],'the new preview uses the edited clip level');
    assert.equal(renders[1].options.instrumentalVolume,0.65,'the new preview uses the edited instrumental level');

    await React.act(async()=>rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${soundbite.id}"]`).click());
    assert.equal(rootElement.querySelector('[data-testid="rendered-mix-preview"]'),null,'changing the selected soundbite removes the previous preview');
    await React.act(async()=>rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${replacementSoundbite.id}"]`).click());
    await React.act(async()=>{
      instrumentalPicker.value=replacementInstrumental.id;
      instrumentalPicker.dispatchEvent(new Event('change',{bubbles:true}));
    });
    assert.equal(rootElement.querySelector('[data-testid="button-save-layered-mix"]'),null,'a preview for old source tracks is not saveable');
    const replacementStart=rootElement.querySelector(`[data-testid="range-layer-start-${replacementSoundbite.id}"]`);
    await waitFor(()=>replacementStart&&!replacementStart.disabled,'the replacement clip timing control');
    await renderPreview();
    assert.equal(renders[2].base,'replacement instrumental','the rerender uses the selected instrumental');
    assert.deepEqual(renders[2].clips,['replacement soundbite'],'the rerender uses the selected soundbite');
    assert.equal(rootElement.querySelector('[data-testid="button-save-layered-mix"]')!==null,true,'the new render can be saved');
    assert.equal(renders.length,3,'each explicit render uses one current mix configuration');
  }finally{
    await React.act(async()=>root.unmount());
    if(mediaSourceDescriptor)Object.defineProperty(mediaPrototype,'src',mediaSourceDescriptor);
    else delete mediaPrototype.src;
    mediaPrototype.pause=originalPause;
    if(createObjectURL)URL.createObjectURL=createObjectURL;
    else delete URL.createObjectURL;
    rootElement.replaceChildren();
    await contentRepository.clear();
  }
});

test('MP4 cover title, album, and creator accept typing and pass the edited values to render', async()=>{
  await contentRepository.clear();
  const song=newSongProject();
  song.title='Original mix name';
  song.lyrics='First lyric line\nSecond lyric line';
  song.audio=new Blob(['audio'],{type:'audio/mpeg'});
  song.audioName='original-mix.mp3';
  song.cover=new Blob(['cover'],{type:'image/jpeg'});
  song.coverName='cover.jpg';
  await contentRepository.saveSong(song);
  const rootElement=document.getElementById('root');
  const root=createRoot(rootElement);
  let renderedLyrics='';
  let renderedMetadata;
  try{
    await React.act(async()=>root.render(React.createElement(ContentStudio,{
      workspace:{},onOpenSource:()=>{},notify:()=>{},
      renderCoverFrame:async(_cover,_title,_album,_creator,lyrics)=>{renderedLyrics=lyrics;return new Blob(['rendered cover'],{type:'image/jpeg'});},
      renderCover:async(_audio,_cover,metadata)=>{renderedMetadata=metadata;return new Blob(['rendered mp4'],{type:'video/mp4'});},
    })));
    await waitFor(()=>rootElement.querySelector(`[data-testid="button-finish-mp4-${song.id}"]`),'the MP4 setup button');
    await React.act(async()=>rootElement.querySelector(`[data-testid="button-finish-mp4-${song.id}"]`).click());
    const values=[
      [`input-mp4-title-${song.id}`,'Mermaid Engine (1)'],
      [`input-mp4-album-${song.id}`,'Biggest Fan'],
      [`input-mp4-creator-${song.id}`,'Aquifer Studio'],
    ];
    for(const [testId,value] of values){
      const input=rootElement.querySelector(`[data-testid="${testId}"]`);
      assert.equal(input.disabled,false,`${testId} is editable before rendering`);
      assert.equal(rootElement.querySelector(`label[for="${input.id}"]`)?.textContent,value==='Mermaid Engine (1)'?'Song title':value==='Biggest Fan'?'Album':'Creator','the text field has an explicit associated label');
      await React.act(async()=>{
        input.focus();
        Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(input,value);
        input.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
      });
      assert.equal(document.activeElement,input,'typing leaves focus in the field');
      assert.equal(input.value,value,`${testId} retains typed text`);
    }
    const create=rootElement.querySelector(`[data-testid="button-create-mp4-${song.id}"]`);
    assert.equal(create.disabled,false,'the ready cover can be rendered with edited text');
    const lyricsToggle=rootElement.querySelector(`[data-testid="checkbox-mp4-lyrics-${song.id}"]`);
    assert.ok(lyricsToggle.checked,'lyrics are included by default when the track has lyrics');
    await React.act(async()=>lyricsToggle.click());
    assert.equal(lyricsToggle.checked,false,'lyrics can be left off the cover');
    await React.act(async()=>lyricsToggle.click());
    await React.act(async()=>create.click());
    await waitFor(async()=>Boolean((await contentRepository.load()).songs.find(item=>item.id===song.id)?.coverVideo),'the MP4 with lyrics artwork to save');
    assert.equal(renderedLyrics,'First lyric line\nSecond lyric line','the cover renderer receives the track lyrics');
    assert.deepEqual(renderedMetadata,{title:'Mermaid Engine (1)',album:'Biggest Fan',creator:'Aquifer Studio'});
  }finally{
    await React.act(async()=>root.unmount());
    rootElement.replaceChildren();
    await contentRepository.clear();
  }
});

test('cover MP4 bitrate rises above the old cap while staying within the size budget',()=>{
  const bitrate=calculateCoverVideoBitrate(240);
  assert.ok(bitrate>180_000,'four-minute songs are no longer capped at the old 180 kbps video rate');
  assert.ok((bitrate+128_000)*240/8<20_000_000,'the video and 128 kbps audio fit under the 20 MB limit with headroom');
  assert.throws(()=>calculateCoverVideoBitrate(0),/duration/);
  assert.throws(()=>calculateCoverVideoBitrate(60*60),/too long/);
});

test('saved mix has a full MP3 player before downloading the same rendered file', async()=>{
  const {RenderedMixPreview}=await vite.ssrLoadModule('/src/components/layered-mix-preview.tsx');
  const element=document.getElementById('root');
  const root=createRoot(element);
  const blob=new Blob(['rendered MP3 including all tails'],{type:'audio/mpeg'});
  const originalCreate=URL.createObjectURL;
  const originalPause=dom.window.HTMLMediaElement.prototype.pause;
  let suppliedBlob;
  let downloadCount=0;
  let stoppedLivePreview=false;
  URL.createObjectURL=value=>{suppliedBlob=value;return 'blob:finished-mix';};
  dom.window.HTMLMediaElement.prototype.pause=()=>{};
  try{
    await React.act(async()=>root.render(React.createElement(RenderedMixPreview,{
      blob,filename:'finished.mp3',saved:true,
      onPlay:()=>{stoppedLivePreview=true;},
      onSave:()=>{},
      onDownload:()=>{assert.equal(suppliedBlob,blob);downloadCount++;},
    })));
    const player=element.querySelector('[data-testid="audio-rendered-mix-preview"]');
    const download=element.querySelector('[data-testid="button-download-layered-mix"]');
    assert.ok(player.controls,'the full rendered file can be played before export');
    assert.equal(suppliedBlob,blob,'the audio player uses the completed MP3, not the instrumental');
    assert.equal(player.getAttribute('src'),'blob:finished-mix');
    assert.ok(player.compareDocumentPosition(download)&dom.window.Node.DOCUMENT_POSITION_FOLLOWING,'listen comes before download');
    await React.act(async()=>player.dispatchEvent(new Event('play')));
    assert.equal(stoppedLivePreview,true,'listening to the final file stops the live mixer to avoid overlapping playback');
    assert.equal(downloadCount,0,'rendering or playing does not download automatically');
    await React.act(async()=>download.click());
    assert.equal(downloadCount,1,'download is an explicit separate action');
  }finally{
    await React.act(async()=>root.unmount());
    URL.createObjectURL=originalCreate;
    dom.window.HTMLMediaElement.prototype.pause=originalPause;
    element.replaceChildren();
  }
});

test('Content Studio reopens mixer selections and clearly retains missing source IDs', async()=>{
  await contentRepository.clear();
  const mediaPrototype=dom.window.HTMLMediaElement.prototype;
  const mediaSourceDescriptor=Object.getOwnPropertyDescriptor(mediaPrototype,'src');
  const originalPlay=mediaPrototype.play;
  const originalPause=mediaPrototype.pause;
  const originalCreateObjectURL=URL.createObjectURL;
  URL.createObjectURL=()=>`blob:mixer-draft-reopen`;
  mediaPrototype.play=function(){Object.defineProperty(this,'paused',{configurable:true,value:false});return Promise.resolve();};
  mediaPrototype.pause=function(){Object.defineProperty(this,'paused',{configurable:true,value:true});};
  Object.defineProperty(mediaPrototype,'src',{
    configurable:true,
    get(){return this._mixerDraftTestSource??'';},
    set(value){
      this._mixerDraftTestSource=value;
      if(this.tagName==='AUDIO'){
        Object.defineProperty(this,'duration',{configurable:true,value:180});
        setTimeout(()=>this.dispatchEvent(new dom.window.Event('loadedmetadata')),0);
      }
    },
  });
  const instrumental=newSongProject();
  instrumental.title='Draft instrumental';
  instrumental.audio=new Blob(['source instrumental'],{type:'audio/mpeg'});
  instrumental.audioName='draft-instrumental.mp3';
  const soundbite=newSongProject();
  soundbite.title='Draft soundbite';
  soundbite.audio=new Blob(['source soundbite'],{type:'audio/mpeg'});
  soundbite.audioName='draft-soundbite.mp3';
  await contentRepository.saveSongs([instrumental,soundbite]);

  const rootElement=document.getElementById('root');
  let root=createRoot(rootElement);
  const renderStudio=async()=>React.act(async()=>root.render(React.createElement(ContentStudio,{
    workspace:{},onOpenSource:()=>{},notify:()=>{},
  })));
  try{
    await renderStudio();
    await waitFor(()=>rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${soundbite.id}"]`),'the original mixer tracks');
    await React.act(async()=>{
      const picker=rootElement.querySelector('[data-testid="select-layer-instrumental"]');
      picker.value=instrumental.id;
      picker.dispatchEvent(new Event('change',{bubbles:true}));
      rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${soundbite.id}"]`).click();
    });
    const start=rootElement.querySelector(`[data-testid="range-layer-start-${soundbite.id}"]`);
    await waitFor(()=>start&&!start.disabled,'the placement slider');
    const setRange=(input,value)=>Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(input,String(value));
    await React.act(async()=>{
      setRange(start,27);
      start.dispatchEvent(new Event('input',{bubbles:true}));
      start.dispatchEvent(new Event('change',{bubbles:true}));
      const instrumentalLevel=rootElement.querySelector('[data-testid="range-instrumental-volume"]');
      setRange(instrumentalLevel,0.35);
      instrumentalLevel.dispatchEvent(new Event('input',{bubbles:true}));
      instrumentalLevel.dispatchEvent(new Event('change',{bubbles:true}));
      const soundbiteLevel=rootElement.querySelector(`[data-testid="range-layer-volume-${soundbite.id}"]`);
      setRange(soundbiteLevel,0.65);
      soundbiteLevel.dispatchEvent(new Event('input',{bubbles:true}));
      soundbiteLevel.dispatchEvent(new Event('change',{bubbles:true}));
      rootElement.querySelector('.layer-mixer-archive input').click();
    });
    await waitFor(async()=>{
      const draft=await contentRepository.loadMixerDraft();
      return draft?.instrumentalId===instrumental.id
        &&draft.soundbiteIds.includes(soundbite.id)
        &&draft.layerStartSeconds[soundbite.id]===27
        &&draft.soundbiteVolumes[soundbite.id]===0.65
        &&draft.instrumentalVolume===0.35
        &&draft.soundbiteVolume===0.8
        &&draft.archiveSoundbitesAfterMix===false;
    },'the complete mixer draft to save');
    await React.act(async()=>root.unmount());
    rootElement.replaceChildren();
    root=createRoot(rootElement);

    await renderStudio();
    await waitFor(()=>rootElement.querySelector(`[data-testid="range-layer-start-${soundbite.id}"]`),'the restored mixer placement');
    assert.equal(rootElement.querySelector('[data-testid="select-layer-instrumental"]').value,instrumental.id);
    assert.equal(rootElement.querySelector(`[data-testid="checkbox-layer-soundbite-${soundbite.id}"]`).checked,true);
    assert.equal(rootElement.querySelector(`[data-testid="range-layer-start-${soundbite.id}"]`).value,'27');
    assert.equal(rootElement.querySelector('[data-testid="range-instrumental-volume"]').value,'0.35');
    assert.equal(rootElement.querySelector(`[data-testid="range-layer-volume-${soundbite.id}"]`).value,'0.65');
    assert.equal(rootElement.querySelector('.layer-mixer-archive input').checked,false);
    assert.equal(await (await contentRepository.load()).songs.find(song=>song.id===soundbite.id).audio.text(),'source soundbite','reopening leaves source media unchanged');

    await React.act(async()=>root.unmount());
    rootElement.replaceChildren();
    await contentRepository.removeSongs([soundbite.id]);
    root=createRoot(rootElement);
    await renderStudio();
    await waitFor(()=>rootElement.querySelector(`[data-testid="button-remove-missing-soundbite-${soundbite.id}"]`),'an explicit missing-source recovery action');
    assert.ok(rootElement.querySelector('[data-testid="missing-mixer-sources"]').textContent.includes('no longer in your library'));
    await React.act(async()=>rootElement.querySelector(`[data-testid="button-remove-missing-soundbite-${soundbite.id}"]`).click());
    await waitFor(async()=>(await contentRepository.loadMixerDraft()).soundbiteIds.length===0,'the removed missing track to leave the draft');
  }finally{
    await React.act(async()=>root.unmount());
    if(mediaSourceDescriptor)Object.defineProperty(mediaPrototype,'src',mediaSourceDescriptor);
    else delete mediaPrototype.src;
    mediaPrototype.play=originalPlay;
    mediaPrototype.pause=originalPause;
    if(originalCreateObjectURL)URL.createObjectURL=originalCreateObjectURL;
    else delete URL.createObjectURL;
    rootElement.replaceChildren();
    await contentRepository.clear();
  }
});

test('Content Studio keeps failed upload files and their retry actions across navigation', async()=>{
  await contentRepository.clear();
  await clearFailedMediaUploads();
  const rootElement=document.getElementById('root');
  let root=createRoot(rootElement);
  const originalPut=IDBObjectStore.prototype.put;
  let failuresRemaining=2;
  let putPatched=false;
  const renderStudio=async()=>React.act(async()=>root.render(React.createElement(ContentStudio,{
    workspace:{},onOpenSource:()=>{},notify:()=>{},
  })));
  try{
    await renderStudio();
    const fileInput=rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput,'media file picker is rendered');
    const files=[
      new File(['first session retry'], 'first-session-retry.mp3', {type:'audio/mpeg'}),
      new File(['second session retry'], 'second-session-retry.mp3', {type:'audio/mpeg'}),
    ];
    Object.defineProperty(fileInput,'files',{configurable:true,get:()=>files});
    IDBObjectStore.prototype.put=function(...args){
      const request=originalPut.apply(this,args);
      if(this.name==='songs'&&failuresRemaining>0){
        failuresRemaining--;
        request.addEventListener('success',()=>this.transaction.abort(),{once:true});
      }
      return request;
    };
    putPatched=true;
    await React.act(async()=>fileInput.dispatchEvent(new Event('change',{bubbles:true})));
    await waitFor(()=>rootElement.querySelectorAll('[data-testid^="failed-media-upload-"]').length===2,'both failed uploads');
    IDBObjectStore.prototype.put=originalPut;
    putPatched=false;

    const originalRows=[...rootElement.querySelectorAll('[data-testid^="failed-media-upload-"]')];
    const originalIds=originalRows.map(row=>row.dataset.testid);
    await React.act(async()=>root.unmount());
    rootElement.replaceChildren();
    root=createRoot(rootElement);
    await renderStudio();

    const restoredRows=()=>[...rootElement.querySelectorAll('[data-testid^="failed-media-upload-"]')];
    await waitFor(()=>restoredRows().length===2,'the failed uploads after reopening Content Studio');
    assert.deepEqual(restoredRows().map(row=>row.dataset.testid),originalIds,'each retry stays paired with its original queue entry');
    assert.ok(restoredRows()[0].textContent.includes(files[0].name));
    assert.ok(restoredRows()[1].textContent.includes(files[1].name));
    assert.equal((await contentRepository.load()).songs.length,0,'the failed files were not written to the library');

    await React.act(async()=>restoredRows()[0].querySelector('[data-testid^="button-retry-media-"]').click());
    await waitFor(async()=>restoredRows().length===1&&(await contentRepository.load()).songs.length===1,'the first retry to save while the other remains');
    const saved=(await contentRepository.load()).songs[0];
    assert.equal(await saved.audio.text(),'first session retry','the restored retry saves its paired file');
    assert.ok(restoredRows()[0].textContent.includes(files[1].name),'success clears only the corresponding failed upload');
    await React.act(async()=>restoredRows()[0].querySelector('[data-testid^="button-retry-media-"]').click());
    await waitFor(async()=>restoredRows().length===0&&(await contentRepository.load()).songs.length===2,'the remaining failed upload to retry');
    const savedAudio=await Promise.all((await contentRepository.load()).songs.map(song=>song.audio.text()));
    assert.deepEqual(savedAudio.sort(),['first session retry','second session retry'],'each restored retry saves the correct file');
  }finally{
    if(putPatched)IDBObjectStore.prototype.put=originalPut;
    await React.act(async()=>root.unmount());
    rootElement.replaceChildren();
    await clearFailedMediaUploads();
    await contentRepository.clear();
  }
});

test('Content Studio restores failed MP4 retries after reload and removes saved retry entries', async()=>{
  await contentRepository.clear();
  await clearFailedMediaUploads();
  const rootElement=document.getElementById('root');
  let root=createRoot(rootElement);
  const originalPut=IDBObjectStore.prototype.put;
  let failuresRemaining=2;
  let putPatched=false;
  const files=[
    new File(['first failed MP4 bytes'], 'first-reload-retry.mp4', {type:'video/mp4'}),
    new File(['second failed MP4 bytes'], 'second-reload-retry.mp4', {type:'video/mp4'}),
  ];
  const renderStudio=async()=>React.act(async()=>root.render(React.createElement(ContentStudio,{
    workspace:{},onOpenSource:()=>{},notify:()=>{},
  })));
  try{
    await renderStudio();
    const fileInput=rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput,'media file picker is rendered');
    Object.defineProperty(fileInput,'files',{configurable:true,get:()=>files});
    IDBObjectStore.prototype.put=function(...args){
      const request=originalPut.apply(this,args);
      if(this.name==='songs'&&failuresRemaining>0){
        failuresRemaining--;
        request.addEventListener('success',()=>this.transaction.abort(),{once:true});
      }
      return request;
    };
    putPatched=true;
    await React.act(async()=>fileInput.dispatchEvent(new Event('change',{bubbles:true})));
    await waitFor(()=>rootElement.querySelectorAll('[data-testid^="failed-media-upload-"]').length===2,'both MP4 saves to fail');
    assert.equal(failuresRemaining,0,'the two library writes were forced to fail');
    IDBObjectStore.prototype.put=originalPut;
    putPatched=false;

    const originalRows=[...rootElement.querySelectorAll('[data-testid^="failed-media-upload-"]')];
    const originalIds=originalRows.map(row=>row.dataset.testid);
    await React.act(async()=>root.unmount());
    rootElement.replaceChildren();

    await loadFailedMediaUploads();
    const rehydrated=getFailedMediaUploads();
    assert.equal(rehydrated.length,2,'both failed MP4s were restored from browser storage');
    const firstRehydrated=rehydrated.find(upload=>upload.file.name===files[0].name);
    assert.ok(firstRehydrated,'the first retry keeps its original identity and filename');
    assert.notEqual(firstRehydrated.file,files[0],'the retry file was reconstructed from persisted data');
    assert.equal(await firstRehydrated.file.text(),'first failed MP4 bytes','the persisted retry keeps the original bytes');

    root=createRoot(rootElement);
    await renderStudio();
    const restoredRows=()=>[...rootElement.querySelectorAll('[data-testid^="failed-media-upload-"]')];
    await waitFor(()=>restoredRows().length===2,'the failed MP4 retries to appear after reload');
    assert.deepEqual(restoredRows().map(row=>row.dataset.testid).sort(),originalIds.sort(),'retry identities survive reload');

    const firstRow=()=>restoredRows().find(row=>row.textContent.includes(files[0].name));
    await React.act(async()=>firstRow().querySelector('[data-testid^="button-retry-media-"]').click());
    await waitFor(async()=>restoredRows().length===1&&(await contentRepository.load()).songs.length===1,'the first persisted MP4 to save');
    const saved=(await contentRepository.load()).songs[0];
    assert.equal(saved.videoName,files[0].name,'the retry saves the original MP4 name');
    assert.equal(await saved.video.text(),'first failed MP4 bytes','the retry saves the original MP4 bytes');
    assert.ok(restoredRows()[0].textContent.includes(files[1].name),'success clears only its own retry row');

    await React.act(async()=>restoredRows()[0].querySelector('[data-testid^="button-dismiss-media-"]').click());
    await waitFor(()=>restoredRows().length===0,'the dismissed MP4 to leave the retry list');
    await React.act(async()=>loadFailedMediaUploads());
    assert.equal(getFailedMediaUploads().length,0,'dismissing the retry removes its persisted entry');
  }finally{
    if(putPatched)IDBObjectStore.prototype.put=originalPut;
    await React.act(async()=>root.unmount());
    rootElement.replaceChildren();
    await clearFailedMediaUploads();
    await contentRepository.clear();
  }
});

test('Content Studio previews the selected failed MP3 without saving or replacing it', async()=>{
  await contentRepository.clear();
  await clearFailedMediaUploads();
  const rootElement=document.getElementById('root');
  const root=createRoot(rootElement);
  const originalPut=IDBObjectStore.prototype.put;
  const originalCreateObjectURL=URL.createObjectURL;
  const originalRevokeObjectURL=URL.revokeObjectURL;
  const createdBlobs=[];
  let failuresRemaining=2;
  let putPatched=false;
  URL.createObjectURL=blob=>{
    createdBlobs.push(blob);
    return `blob:failed-upload-preview-${createdBlobs.length}`;
  };
  try{
    await React.act(async()=>root.render(React.createElement(ContentStudio,{
      workspace:{},onOpenSource:()=>{},notify:()=>{},
    })));
    const fileInput=rootElement.querySelector('[data-testid="input-media-upload"]');
    assert.ok(fileInput,'media file picker is rendered');
    const files=[
      new File(['first clip bytes'],'same-name.mp3',{type:'audio/mpeg'}),
      new File(['other clip bytes'],'same-name.mp3',{type:'audio/mpeg'}),
    ];
    assert.equal(files[0].size,files[1].size,'the files have the same size');
    Object.defineProperty(fileInput,'files',{configurable:true,get:()=>files});
    IDBObjectStore.prototype.put=function(...args){
      const request=originalPut.apply(this,args);
      if(this.name==='songs'&&failuresRemaining>0){
        failuresRemaining--;
        request.addEventListener('success',()=>this.transaction.abort(),{once:true});
      }
      return request;
    };
    putPatched=true;
    await React.act(async()=>fileInput.dispatchEvent(new Event('change',{bubbles:true})));
    await waitFor(()=>rootElement.querySelectorAll('[data-testid^="failed-media-upload-"]').length===2,'both same-named uploads to fail');
    IDBObjectStore.prototype.put=originalPut;
    putPatched=false;

    const rows=[...rootElement.querySelectorAll('[data-testid^="failed-media-upload-"]')];
    assert.ok(rows.every(row=>row.textContent.includes('same-name.mp3')),'both failed rows show the same filename');
    assert.ok(rows.every(row=>row.querySelector('[data-testid^="failed-media-details-"]').textContent.includes('audio/mpeg')),'both rows show the same media type');
    const previewButton=rows[0].querySelector('[data-testid^="button-preview-failed-media-"]');
    const retryButton=rows[0].querySelector('[data-testid^="button-retry-media-"]');
    assert.ok(previewButton,'the failed MP3 has its own preview control');
    assert.ok(retryButton,'the retry action remains available');
    assert.notEqual(previewButton,retryButton,'previewing is separate from retrying');
    assert.equal(rootElement.querySelector('[data-testid^="audio-preview-failed-media-"]'),null,'the player is created only when requested');

    await React.act(async()=>previewButton.click());
    const audioTestId=rows[0].dataset.testid.replace('failed-media-upload-','audio-preview-failed-media-');
    await waitFor(()=>rootElement.querySelector(`[data-testid="${audioTestId}"]`),'the failed MP3 audio player');
    const player=rootElement.querySelector(`[data-testid="${audioTestId}"]`);
    assert.equal(player.getAttribute('src'),'blob:failed-upload-preview-1','the player uses a local URL for the original file');
    assert.equal(createdBlobs[0],files[0],'the preview URL is created from the exact original in-memory File');
    assert.equal((await contentRepository.load()).songs.length,0,'previewing does not save a library item');
    assert.equal(files[0].name,'same-name.mp3','previewing does not change the file name');
    assert.equal(await files[0].text(),'first clip bytes','previewing does not change the file contents');

    await React.act(async()=>retryButton.click());
    await waitFor(async()=>rootElement.querySelectorAll('[data-testid^="failed-media-upload-"]').length===1&&(await contentRepository.load()).songs.length===1,'the selected file to save on retry');
    const saved=(await contentRepository.load()).songs[0];
    assert.equal(await saved.audio.text(),'first clip bytes','retry saves the same file that was previewed');
    assert.ok(rootElement.querySelector('[data-testid^="failed-media-upload-"]').textContent.includes('same-name.mp3'),'the other same-named file remains queued');
  }finally{
    if(putPatched)IDBObjectStore.prototype.put=originalPut;
    await React.act(async()=>root.unmount());
    rootElement.replaceChildren();
    if(originalCreateObjectURL)URL.createObjectURL=originalCreateObjectURL;
    else delete URL.createObjectURL;
    if(originalRevokeObjectURL)URL.revokeObjectURL=originalRevokeObjectURL;
    else delete URL.revokeObjectURL;
    await clearFailedMediaUploads();
    await contentRepository.clear();
  }
});

test('Content Studio orders named video clips, adds a library soundtrack, and saves a separate MP4',async()=>{
  await contentRepository.clear();
  const first=newSongProject();
  first.title='First visual';
  first.video=new Blob(['first source video'],{type:'video/mp4'});
  first.videoName='first.mp4';
  const second=newSongProject();
  second.title='Second visual';
  second.video=new Blob(['second source video'],{type:'video/mp4'});
  second.videoName='second.mp4';
  const soundtrack=newSongProject();
  soundtrack.title='Original song';
  soundtrack.audio=new Blob(['soundtrack bytes'],{type:'audio/mpeg'});
  soundtrack.audioName='original-song.mp3';
  await contentRepository.saveSongs([first,second,soundtrack]);

  const rootElement=document.getElementById('root');
  const root=createRoot(rootElement);
  const notifications=[];
  const calls=[];
  const rendered=new Blob(['new video output'],{type:'video/mp4'});
  try{
    await React.act(async()=>root.render(React.createElement(ContentStudio,{
      workspace:{},onOpenSource:()=>{},notify:message=>notifications.push(message),
      renderVideo:async(clips,options)=>{calls.push({clips,options});return rendered;},
    })));
    await waitFor(()=>rootElement.querySelector(`[data-testid="checkbox-video-clip-${first.id}"]`)
      &&rootElement.querySelector(`[data-testid="checkbox-video-clip-${second.id}"]`),'the named video sources');

    await React.act(async()=>{
      rootElement.querySelector(`[data-testid="checkbox-video-clip-${first.id}"]`).click();
      rootElement.querySelector(`[data-testid="checkbox-video-clip-${second.id}"]`).click();
    });
    await React.act(async()=>{
      rootElement.querySelector('[data-testid="video-mixer-sequence"] li:last-child [data-testid^="button-move-video-up-"]').click();
      const mode=rootElement.querySelector('[data-testid="select-video-audio-mode"]');
      mode.value='soundtrack';
      mode.dispatchEvent(new Event('change',{bubbles:true}));
      const music=rootElement.querySelector('[data-testid="select-video-soundtrack"]');
      music.value=soundtrack.id;
      music.dispatchEvent(new Event('change',{bubbles:true}));
      const title=rootElement.querySelector('[data-testid="input-video-mix-title"]');
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(title,'Two-scene story');
      title.dispatchEvent(new Event('input',{bubbles:true}));
    });

    const create=rootElement.querySelector('[data-testid="button-create-video-mix"]');
    assert.equal(create.disabled,false,'the configured sequence can be exported');
    await React.act(async()=>create.click());
    await waitFor(()=>calls.length===1,'the local video renderer to run');
    await waitFor(async()=>Boolean((await contentRepository.load()).songs.find(song=>song.title==='Two-scene story'))||notifications.length>0,'the video mix to save or report an error');
    assert.ok((await contentRepository.load()).songs.some(song=>song.title==='Two-scene story'),notifications.join('\n')||'the new video track should save');

    assert.equal(calls.length,1,'the renderer runs once');
    assert.deepEqual(calls[0].clips.map(clip=>clip.fileName),['second.mp4','first.mp4'],'manual sequence order is passed to the renderer');
    assert.equal(calls[0].options.title,'Two-scene story');
    assert.equal(calls[0].options.audioMode,'soundtrack');
    assert.equal(await calls[0].options.soundtrack.text(),'soundtrack bytes','the selected MP3 is used as the soundtrack');

    const saved=(await contentRepository.load()).songs.find(song=>song.title==='Two-scene story');
    assert.ok(saved,'a new track is saved');
    assert.equal(await saved.video.text(),'new video output');
    assert.equal(saved.videoName,'Two-scene story.mp4');
    assert.deepEqual(saved.videoMixSourceIds,[second.id,first.id]);
    assert.deepEqual(saved.videoMixSourceTitles,['Second visual','First visual']);
    assert.equal(saved.videoMixAudioMode,'soundtrack');
    assert.equal(saved.videoMixSoundtrackSourceId,soundtrack.id);
    assert.equal(await saved.sourceAudio.text(),'soundtrack bytes','the MP3 remains available on the output track');
    assert.equal(await first.video.text(),'first source video','the original source clip remains unchanged');
    assert.equal(await second.video.text(),'second source video','the other original source clip remains unchanged');
    assert.ok(notifications.some(message=>message.includes('original clips were not changed')));
    await waitFor(async()=>{
      const draft=await contentRepository.loadMixerDraft();
      return draft?.videoClipIds?.[0]===second.id&&draft.videoSequence?.[0]?.clipId===second.id&&draft.videoAudioMode==='soundtrack'&&draft.videoSoundtrackId===soundtrack.id&&draft.videoTitle==='Two-scene story';
    },'the video mixer draft to persist');
  }finally{
    await React.act(async()=>root.unmount());
    rootElement.replaceChildren();
    await contentRepository.clear();
  }
});

test('video cut suggestions can be reviewed, adjusted, saved, and rendered as a segment',async()=>{
  await contentRepository.clear();
  const source=makeExistingSong({video:true});
  source.title='Long visual';
  source.videoName='long-visual.mp4';
  await contentRepository.saveSong(source);
  const rootElement=document.getElementById('root');
  const root=createRoot(rootElement);
  const notifications=[];
  const calls=[];
  try{
    await React.act(async()=>root.render(React.createElement(ContentStudio,{
      workspace:{},onOpenSource:()=>{},notify:message=>notifications.push(message),
      detectCuts:async(blob)=>({durationSeconds:10,cutsSeconds:[4,7]}),
      renderVideo:async(clips,options)=>{calls.push({clips,options});return new Blob(['trimmed output'],{type:'video/mp4'});},
    })));
    await waitFor(()=>rootElement.querySelector(`[data-testid="button-detect-video-cuts-${source.id}"]`),'the visual cut detection action');
    await React.act(async()=>rootElement.querySelector(`[data-testid="button-detect-video-cuts-${source.id}"]`).click());
    await waitFor(()=>rootElement.querySelector(`[data-testid="video-cut-suggestion-${source.id}-2"]`),'the suggested visual segments');
    const trimIn=rootElement.querySelector(`[data-testid="range-video-suggestion-in-${source.id}-0"]`);
    await React.act(async()=>{
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(trimIn,'0.5');
      trimIn.dispatchEvent(new Event('input',{bubbles:true}));
      trimIn.dispatchEvent(new Event('change',{bubbles:true}));
    });
    assert.ok(rootElement.querySelector(`[data-testid="video-cut-suggestion-${source.id}-0"]`).textContent.includes('0:00.5 – 0:04.0'),'the creator can review the adjusted in/out range');
    await React.act(async()=>rootElement.querySelector(`[data-testid="button-add-video-suggestion-${source.id}-0"]`).click());
    const create=rootElement.querySelector('[data-testid="button-create-video-mix"]');
    assert.equal(create.disabled,false,'the reviewed segment is ready to export');
    await React.act(async()=>create.click());
    await waitFor(()=>calls.length===1,'the segment renderer');
    await waitFor(async()=>Boolean((await contentRepository.load()).songs.find(song=>song.title==='Video montage')),'the new segment-based MP4');
    assert.equal(calls[0].clips[0].sourceId,source.id);
    assert.equal(calls[0].clips[0].trimStartSeconds,0.5);
    assert.equal(calls[0].clips[0].trimEndSeconds,4);
    assert.equal(await source.video.text(),'original mp4','cut review and export leave the source MP4 unchanged');
    const draft=await contentRepository.loadMixerDraft();
    assert.equal(draft.videoSequence[0].startSeconds,0.5,'the adjusted segment persists in the local mixer draft');
    assert.equal(draft.videoSequence[0].endSeconds,4);
  }finally{
    await React.act(async()=>root.unmount());
    rootElement.replaceChildren();
    await contentRepository.clear();
  }
});

test('Content Studio blends clip audio and soundtrack at saved independent levels',async()=>{
  await contentRepository.clear();
  const clip=newSongProject();
  clip.title='Clip with sound';
  clip.video=new Blob(['original clip'],{type:'video/mp4'});
  clip.videoName='clip.mp4';
  const soundtrack=newSongProject();
  soundtrack.title='Background music';
  soundtrack.audio=new Blob(['original music'],{type:'audio/mpeg'});
  soundtrack.audioName='music.mp3';
  await contentRepository.saveSongs([clip,soundtrack]);
  const rootElement=document.getElementById('root');
  const root=createRoot(rootElement);
  const calls=[];
  const rendered=new Blob(['blended video'],{type:'video/mp4'});
  try{
    await React.act(async()=>root.render(React.createElement(ContentStudio,{
      workspace:{},onOpenSource:()=>{},notify:()=>{},
      renderVideo:async(clips,options)=>{calls.push({clips,options});return rendered;},
    })));
    await waitFor(()=>rootElement.querySelector(`[data-testid="checkbox-video-clip-${clip.id}"]`),'the video clip');
    await React.act(async()=>{
      rootElement.querySelector(`[data-testid="checkbox-video-clip-${clip.id}"]`).click();
      const mode=rootElement.querySelector('[data-testid="select-video-audio-mode"]');
      mode.value='blend';
      mode.dispatchEvent(new Event('change',{bubbles:true}));
      const music=rootElement.querySelector('[data-testid="select-video-soundtrack"]');
      music.value=soundtrack.id;
      music.dispatchEvent(new Event('change',{bubbles:true}));
    });
    const setRange=(input,value)=>{
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(input,String(value));
      input.dispatchEvent(new Event('input',{bubbles:true}));
      input.dispatchEvent(new Event('change',{bubbles:true}));
    };
    await React.act(async()=>{
      setRange(rootElement.querySelector('[data-testid="range-video-clip-volume"]'),0.65);
      setRange(rootElement.querySelector('[data-testid="range-video-soundtrack-volume"]'),0.3);
    });
    await React.act(async()=>rootElement.querySelector('[data-testid="button-create-video-mix"]').click());
    await waitFor(()=>calls.length===1,'the blend renderer');
    await waitFor(async()=>(await contentRepository.load()).songs.some(song=>song.title==='Video montage'),'the blended video track');
    const saved=(await contentRepository.load()).songs.find(song=>song.title==='Video montage');
    assert.equal(calls[0].options.audioMode,'blend');
    assert.equal(calls[0].options.clipVolume,0.65);
    assert.equal(calls[0].options.soundtrackVolume,0.3);
    assert.equal(saved.videoMixAudioMode,'blend');
    assert.equal(saved.videoMixClipVolume,0.65);
    assert.equal(saved.videoMixSoundtrackVolume,0.3);
    assert.deepEqual(saved.videoMixSourceIds,[clip.id]);
    assert.equal(saved.videoMixSoundtrackSourceId,soundtrack.id);
    assert.equal(await saved.sourceAudio.text(),'original music');
    assert.equal(await clip.video.text(),'original clip');
    await waitFor(async()=>{
      const draft=await contentRepository.loadMixerDraft();
      return draft?.videoAudioMode==='blend'&&draft.videoClipVolume===0.65&&draft.videoSoundtrackVolume===0.3;
    },'the blend settings to persist in the mixer draft');
  }finally{
    await React.act(async()=>root.unmount());
    rootElement.replaceChildren();
    await contentRepository.clear();
  }
});

test('visual cut scoring suggests abrupt frame changes and ignores gradual small differences',()=>{
  const frame=(red,green=red,blue=red)=>{
    const data=new Uint8ClampedArray(4*10);
    for(let pixel=0;pixel<data.length;pixel+=4){data[pixel]=red;data[pixel+1]=green;data[pixel+2]=blue;data[pixel+3]=255;}
    return data;
  };
  assert.deepEqual(findVideoSceneCuts([frame(0),frame(0),frame(255),frame(255)],[0,1,2,3],4),[1.5]);
  assert.deepEqual(findVideoSceneCuts([frame(0),frame(40),frame(75)],[0,1,2],3),[]);
});

test('video montage rejects unsupported clip counts and audio settings before encoding',async()=>{
  const clip={blob:new Blob(['clip'],{type:'video/mp4'}),fileName:'clip.mp4'};
  await assert.rejects(createVideoMontageMp4([],{title:'Empty',audioMode:'silent'}),/at least one video clip/);
  await assert.rejects(createVideoMontageMp4(Array.from({length:9},(_,index)=>({...clip,fileName:`clip-${index}.mp4`})),{title:'Long list',audioMode:'silent'}),/no more than 8 video clips/);
  await assert.rejects(createVideoMontageMp4([clip],{title:'Missing music',audioMode:'soundtrack'}),/Choose an MP3 soundtrack/);
  await assert.rejects(createVideoMontageMp4([clip],{title:'Missing blend music',audioMode:'blend'}),/Choose an MP3 soundtrack/);
  await assert.rejects(createVideoMontageMp4([clip],{title:'Invalid blend level',audioMode:'blend',soundtrack:new Blob(['music']),clipVolume:1.1}),/clip audio level must be between 0 and 1/);
  await assert.rejects(createVideoMontageMp4([clip],{title:'Wrong mode',audioMode:'silent',soundtrack:new Blob(['music'])}),/does not use one/);
  const oversized={...clip,blob:new Blob(['small'])};
  Object.defineProperty(oversized.blob,'size',{value:80*1024*1024+1});
  await assert.rejects(createVideoMontageMp4([oversized],{title:'Oversized',audioMode:'silent'}),/exceed 80 MiB/);
});
