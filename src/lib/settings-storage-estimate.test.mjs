import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { JSDOM } from 'jsdom';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
process.env.PORT ??= '4176';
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

const { createServer } = await import('vite');
const vite = await createServer({
  configFile: path.join(packageRoot, 'vite.config.ts'),
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
});
const { default: App } = await vite.ssrLoadModule('/src/App.tsx');
const { repository } = await vite.ssrLoadModule('/src/lib/repository.ts');
const { contentRepository, newSongProject } = await vite.ssrLoadModule('/src/lib/content-repository.ts');
const { createBackupArchive } = await vite.ssrLoadModule('/src/lib/backup-archive.ts');
const React = await import('react');
const { createRoot } = await import('react-dom/client');

after(async () => {
  await repository.clear();
  await contentRepository.clear();
  await vite.close();
  dom.window.close();
});

async function waitFor(predicate, description) {
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    let matched = false;
    await React.act(async () => {
      await new Promise(resolve => setTimeout(resolve, 10));
      matched = predicate();
    });
    if (matched) return;
  }
  assert.fail(`Timed out waiting for ${description}`);
}

async function click(element) {
  assert.ok(element, 'the expected navigation control is present');
  await React.act(async () => element.click());
}

async function actAndWaitFor(action, predicate, description) {
  await React.act(async () => action());
  await waitFor(predicate, description);
}

async function renderSettings(estimate, { supported = true } = {}) {
  if (supported) {
    Object.defineProperty(dom.window.navigator, 'storage', {
      configurable: true,
      value: { estimate },
    });
  } else {
    delete dom.window.navigator.storage;
  }

  history.replaceState(null, '', '/settings');
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  await React.act(async () => root.render(React.createElement(App)));
  await waitFor(
    () => rootElement.querySelector('[data-testid="status-storage-estimate-value"], [data-testid="status-storage-estimate-unavailable"]'),
    'the completed Settings storage estimate',
  );
  return { root, rootElement };
}

function backupTrack(id, title) {
  const song = newSongProject();
  return {
    ...song,
    id,
    title,
    createdAt: '2026-11-06T12:00:00.000Z',
    updatedAt: '2026-11-06T12:00:00.000Z',
  };
}

async function selectBackupArchive(rootElement, songs) {
  const archive = await createBackupArchive(
    { references: [], books: [], socials: [], preservedImports: [] },
    songs,
  );
  Object.defineProperty(archive, 'name', { value: 'track-restore.zip' });
  const fileInput = rootElement.querySelector('[data-testid="input-backup-file"]');
  Object.defineProperty(fileInput, 'files', { configurable: true, value: [archive] });
  await actAndWaitFor(
    () => fileInput.dispatchEvent(new dom.window.Event('change', { bubbles: true })),
    () => rootElement.querySelector('[data-testid="panel-backup-preview"]'),
    'the selected track backup preview',
  );
}

test('Settings distinguishes zero usage, unavailable estimates, and nonzero capacity', async () => {
  const scenarios = [
    {
      label: 'valid zero usage',
      estimate: async () => ({ usage: 0, quota: 1024 }),
      expected: '[data-testid="status-storage-estimate-value"]',
      text: 'About 0 B used of an estimated 1 KB site storage quota',
    },
    {
      label: 'missing estimate support',
      supported: false,
      expected: '[data-testid="status-storage-estimate-unavailable"]',
      text: 'A storage estimate isn’t available in this browser.',
    },
    {
      label: 'failed estimate request',
      estimate: async () => { throw new Error('Unavailable'); },
      expected: '[data-testid="status-storage-estimate-unavailable"]',
      text: 'A storage estimate isn’t available in this browser.',
    },
    {
      label: 'nonzero usage and remaining capacity',
      estimate: async () => ({ usage: 256, quota: 1024 }),
      expected: '[data-testid="status-storage-estimate-value"]',
      text: 'About 256 B used of an estimated 1 KB site storage quota (about 768 B remaining; 25% used)',
    },
  ];

  for (const scenario of scenarios) {
    const { root, rootElement } = await renderSettings(scenario.estimate, scenario);
    try {
      const status = rootElement.querySelector(scenario.expected);
      assert.ok(status, `${scenario.label} renders its expected Settings state`);
      assert.ok(status.textContent.includes(scenario.text), `${scenario.label} shows the expected estimate`);
    } finally {
      await React.act(async () => root.unmount());
    }
  }
});

test('mixed backup restore names identical tracks it retained', async () => {
  await repository.clear();
  const retainedTracks = [
    backupTrack('retained-track-1', 'First retained track'),
    backupTrack('retained-track-2', 'Second retained track'),
    backupTrack('retained-track-3', 'Third retained track'),
    backupTrack('retained-track-4', 'Fourth retained track'),
  ];
  const savedTracks = await contentRepository.saveSongs(retainedTracks);
  const addedTrack = backupTrack('new-track', 'New track');
  const { root, rootElement } = await renderSettings(async () => ({ usage: 0, quota: 1024 }));

  try {
    await selectBackupArchive(rootElement, [...savedTracks, addedTrack]);
    await actAndWaitFor(
      () => rootElement.querySelector('[data-testid="button-confirm-backup-restore"]').click(),
      () => rootElement.querySelector('[data-testid="status-toast"]')?.textContent.includes('Tracks retained'),
      'the mixed restore summary',
    );

    const summary = rootElement.querySelector('[data-testid="status-toast"]').textContent;
    assert.match(summary, /Backup restored: 1 added, 4 already present/);
    assert.match(summary, /Tracks retained: “First retained track”, “Second retained track”, “Third retained track” and 1 more/);
    assert.doesNotMatch(summary, /Fourth retained track/, 'large skip lists stay concise');
  } finally {
    await React.act(async () => root.unmount());
    await repository.clear();
  }
});

test('all-new backup restore clearly says no tracks were skipped', async () => {
  await repository.clear();
  const { root, rootElement } = await renderSettings(async () => ({ usage: 0, quota: 1024 }));

  try {
    await selectBackupArchive(rootElement, [backupTrack('all-new-track', 'All-new track')]);
    await actAndWaitFor(
      () => rootElement.querySelector('[data-testid="button-confirm-backup-restore"]').click(),
      () => rootElement.querySelector('[data-testid="status-toast"]')?.textContent.includes('No tracks skipped'),
      'the all-new restore summary',
    );

    const summary = rootElement.querySelector('[data-testid="status-toast"]').textContent;
    assert.match(summary, /Backup restored: 1 added; No tracks skipped/);
    assert.doesNotMatch(summary, /already present/);
  } finally {
    await React.act(async () => root.unmount());
    await repository.clear();
  }
});

test('Settings keeps backup and workspace controls available while the estimate is pending', async () => {
  const request = deferred();
  Object.defineProperty(dom.window.navigator, 'storage', {
    configurable: true,
    value: { estimate: () => request.promise },
  });

  history.replaceState(null, '', '/settings');
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);

  try {
    await React.act(async () => root.render(React.createElement(App)));
    await waitFor(
      () => rootElement.querySelector('[data-testid="status-storage-estimate-loading"]'),
      'the pending browser storage estimate',
    );

    assert.ok(rootElement.querySelector('[data-testid="input-backup-file"]'), 'backup import remains available');
    assert.ok(rootElement.querySelector('[data-testid="button-export-backup"]'), 'backup export remains available');
    assert.ok(rootElement.querySelector('[data-testid="panel-browser-storage-estimate"]'), 'the storage estimate card remains rendered');
    assert.ok(rootElement.querySelector('[data-testid="button-clear-workspace"]'), 'workspace clearing remains available');

    request.resolve({ usage: 256, quota: 1024 });
    await waitFor(
      () => rootElement.querySelector('[data-testid="status-storage-estimate-value"]'),
      'the completed browser storage estimate',
    );
    assert.equal(rootElement.querySelector('[data-testid="status-storage-estimate-loading"]'), null, 'the checking message is replaced by the completed estimate');
    assert.ok(rootElement.querySelector('[data-testid="status-storage-estimate-value"]').textContent.includes('About 256 B used'), 'the resolved estimate is shown');
  } finally {
    await React.act(async () => root.unmount());
  }
});

test('Settings can export a backup while the storage estimate is pending', async () => {
  const request = deferred();
  Object.defineProperty(dom.window.navigator, 'storage', {
    configurable: true,
    value: { estimate: () => request.promise },
  });

  history.replaceState(null, '', '/settings');
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const anchorClick = dom.window.HTMLAnchorElement.prototype.click;
  dom.window.HTMLAnchorElement.prototype.click = function () {};

  try {
    await React.act(async () => root.render(React.createElement(App)));
    await waitFor(
      () => rootElement.querySelector('[data-testid="status-storage-estimate-loading"]'),
      'the pending browser storage estimate',
    );

    await click(rootElement.querySelector('[data-testid="button-export-backup"]'));
    await waitFor(
      () => rootElement.querySelector('[data-testid="link-download-backup"]'),
      'a prepared backup archive',
    );

    assert.ok(
      rootElement.querySelector('[data-testid="status-storage-estimate-loading"]'),
      'backup export completes without resolving the storage estimate',
    );
    assert.match(
      rootElement.querySelector('[data-testid="status-backup-export"]').textContent,
      /Backup ready/,
      'the export reports that the backup is ready',
    );
  } finally {
    dom.window.HTMLAnchorElement.prototype.click = anchorClick;
    await React.act(async () => root.unmount());
  }
});

test('Settings can restore a selected backup while the storage estimate is pending', async () => {
  const request = deferred();
  Object.defineProperty(dom.window.navigator, 'storage', {
    configurable: true,
    value: { estimate: () => request.promise },
  });

  history.replaceState(null, '', '/settings');
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  const referenceId = 'restore-during-pending-storage-estimate';
  const now = '2026-11-06T12:00:00.000Z';
  const rawBackup = JSON.stringify({
    application: 'Aquifer',
    formatVersion: 1,
    exportedAt: now,
    references: [{
      id: referenceId,
      title: 'Restored while estimate is pending',
      content: 'Backup content',
      tags: [],
      sourceFilename: 'backup.md',
      createdAt: now,
      updatedAt: now,
      material: { kind: 'source', sourceIds: [] },
    }],
    books: [],
    socials: [],
    preservedImports: [],
  });
  const backupFile = {
    name: 'aquifer-backup.json',
    size: new TextEncoder().encode(rawBackup).byteLength,
    text: async () => rawBackup,
  };

  try {
    await React.act(async () => root.render(React.createElement(App)));
    await waitFor(
      () => rootElement.querySelector('[data-testid="status-storage-estimate-loading"]'),
      'the pending browser storage estimate',
    );

    const fileInput = rootElement.querySelector('[data-testid="input-backup-file"]');
    const chooseBackupButton = rootElement.querySelector('[data-testid="button-choose-backup"]');
    assert.ok(chooseBackupButton, 'backup selection remains available');
    assert.equal(chooseBackupButton.disabled, false, 'backup selection is enabled while the estimate is pending');
    Object.defineProperty(fileInput, 'files', { configurable: true, value: [backupFile] });
    await actAndWaitFor(
      () => fileInput.dispatchEvent(new dom.window.Event('change', { bubbles: true })),
      () => rootElement.querySelector('[data-testid="panel-backup-preview"]'),
      'the selected backup preview',
    );
    await actAndWaitFor(
      () => rootElement.querySelector('[data-testid="button-confirm-backup-restore"]').click(),
      () => rootElement.textContent.includes('Backup restored: 1 added'),
      'the completed backup restore',
    );

    const restored = await repository.load();
    assert.equal(
      restored.references.find(reference => reference.id === referenceId)?.title,
      'Restored while estimate is pending',
      'the selected backup was restored successfully',
    );
    assert.ok(
      rootElement.querySelector('[data-testid="status-storage-estimate-loading"]'),
      'backup restore completes without resolving the storage estimate',
    );
  } finally {
    await React.act(async () => root.unmount());
  }
});

test('a blocked review restore identifies the saved item and keeps its backup selected', async () => {
  await repository.clear();
  const savedBook = {
    id: 'review-conflict-book',
    title: 'Saved manuscript',
    description: '',
    content: 'Saved wording',
    status: 'ready',
    createdAt: '2026-11-06T12:00:00.000Z',
    updatedAt: '2026-11-06T12:00:00.000Z',
    material: {
      kind: 'accepted',
      sourceIds: ['reference:review-source'],
      review: { reviewer: 'Editor', reviewedAt: '2026-11-05T16:45:00.000Z', note: 'Saved decision.' },
      acceptedText: 'Saved wording',
    },
  };
  await repository.saveBook(savedBook);

  const rawBackup = JSON.stringify({
    application: 'Aquifer',
    formatVersion: 1,
    exportedAt: '2026-11-06T12:00:00.000Z',
    references: [],
    books: [{
      ...savedBook,
      material: {
        ...savedBook.material,
        review: { ...savedBook.material.review, note: 'Different decision.' },
      },
    }],
    socials: [],
    preservedImports: [],
  });
  const backupFile = {
    name: 'review-conflict.json',
    size: new TextEncoder().encode(rawBackup).byteLength,
    text: async () => rawBackup,
  };
  const { root, rootElement } = await renderSettings(async () => ({ usage: 0, quota: 1024 }));

  try {
    const fileInput = rootElement.querySelector('[data-testid="input-backup-file"]');
    Object.defineProperty(fileInput, 'files', { configurable: true, value: [backupFile] });
    await actAndWaitFor(
      () => fileInput.dispatchEvent(new dom.window.Event('change', { bubbles: true })),
      () => rootElement.querySelector('[data-testid="panel-backup-preview"]'),
      'the conflicting backup preview',
    );
    await actAndWaitFor(
      () => rootElement.querySelector('[data-testid="button-confirm-backup-restore"]').click(),
      () => rootElement.querySelector('[data-testid="status-backup-error"]'),
      'the actionable restore error',
    );

    const error = rootElement.querySelector('[data-testid="status-backup-error"]');
    assert.match(error.textContent, /saved review on book draft “review-conflict-book” differs from this backup/);
    assert.ok(rootElement.querySelector('[data-testid="panel-backup-preview"]'), 'the selected backup remains available');
    assert.ok(rootElement.querySelector('[data-testid="button-confirm-backup-restore"]'), 'the user can retry or choose another action');
    assert.deepEqual((await repository.load()).books, [savedBook], 'the saved review stays unchanged');
  } finally {
    await React.act(async () => root.unmount());
  }
});

test('Settings refreshes its storage estimate when reopened', async () => {
  const requests = [
    deferred(),
    deferred(),
    deferred(),
  ];
  let estimateCalls = 0;
  Object.defineProperty(dom.window.navigator, 'storage', {
    configurable: true,
    value: {
      estimate: () => {
        const request = requests[estimateCalls++];
        assert.ok(request, 'Settings only requests the expected estimates');
        return request.promise;
      },
    },
  });

  history.replaceState(null, '', '/settings');
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);

  try {
    await React.act(async () => root.render(React.createElement(App)));
    await waitFor(() => estimateCalls === 1, 'the first browser storage estimate request');
    requests[0].resolve({ usage: 256, quota: 1024 });
    await waitFor(
      () => rootElement.querySelector('[data-testid="status-storage-estimate-value"]')?.textContent.includes('About 256 B used'),
      'the initial storage estimate',
    );

    await click(rootElement.querySelector('[data-testid="link-nav-mixer"]'));
    await waitFor(() => rootElement.querySelector('[data-testid="link-nav-mixer"]')?.classList.contains('active'), 'Mixer view active');
    await click(rootElement.querySelector('[data-testid="link-nav-settings"]'));
    await waitFor(
      () => estimateCalls === 2 && rootElement.querySelector('[data-testid="status-storage-estimate-loading"]'),
      'a new estimate request when Settings reopens',
    );
    assert.equal(rootElement.querySelector('[data-testid="status-storage-estimate-value"]'), null, 'the prior value is cleared while the new estimate loads');

    requests[1].resolve({ usage: 512, quota: 2048 });
    await waitFor(
      () => rootElement.querySelector('[data-testid="status-storage-estimate-value"]')?.textContent.includes('About 512 B used'),
      'the refreshed storage estimate',
    );

    await click(rootElement.querySelector('[data-testid="link-nav-mixer"]'));
    await waitFor(() => rootElement.querySelector('[data-testid="link-nav-mixer"]')?.classList.contains('active'), 'Mixer view active before the final return');
    await click(rootElement.querySelector('[data-testid="link-nav-settings"]'));
    await waitFor(
      () => estimateCalls === 3 && rootElement.querySelector('[data-testid="status-storage-estimate-loading"]'),
      'another estimate request when Settings reopens',
    );
    requests[2].reject(new Error('Storage estimate unavailable'));
    await waitFor(
      () => rootElement.querySelector('[data-testid="status-storage-estimate-unavailable"]'),
      'the refreshed unavailable estimate state',
    );
    assert.equal(rootElement.querySelector('[data-testid="status-storage-estimate-value"]'), null, 'the unavailable result replaces the earlier estimate');
  } finally {
    await React.act(async () => root.unmount());
  }
});

test('Settings keeps the newer estimate when an older request resolves later', async () => {
  const requests = [deferred(), deferred()];
  let estimateCalls = 0;
  Object.defineProperty(dom.window.navigator, 'storage', {
    configurable: true,
    value: {
      estimate: () => {
        const request = requests[estimateCalls++];
        assert.ok(request, 'Settings only requests the expected estimates');
        return request.promise;
      },
    },
  });

  history.replaceState(null, '', '/settings');
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);

  try {
    await React.act(async () => root.render(React.createElement(App)));
    await waitFor(() => estimateCalls === 1, 'the first browser storage estimate request');

    await click(rootElement.querySelector('[data-testid="link-nav-mixer"]'));
    await waitFor(() => rootElement.querySelector('[data-testid="link-nav-mixer"]')?.classList.contains('active'), 'Mixer view active');
    await click(rootElement.querySelector('[data-testid="link-nav-settings"]'));
    await waitFor(
      () => estimateCalls === 2 && rootElement.querySelector('[data-testid="status-storage-estimate-loading"]'),
      'a second estimate request after Settings reopens',
    );

    requests[1].resolve({ usage: 512, quota: 2048 });
    await waitFor(
      () => rootElement.querySelector('[data-testid="status-storage-estimate-value"]')?.textContent.includes('About 512 B used'),
      'the newer storage estimate',
    );

    requests[0].resolve({ usage: 256, quota: 1024 });
    await React.act(async () => Promise.resolve());
    assert.ok(
      rootElement.querySelector('[data-testid="status-storage-estimate-value"]')?.textContent.includes('About 512 B used'),
      'the older result does not replace the newer estimate',
    );
    assert.equal(
      rootElement.querySelector('[data-testid="status-storage-estimate-value"]')?.textContent.includes('About 256 B used'),
      false,
      'the late result from the earlier visit is not displayed',
    );
  } finally {
    await React.act(async () => root.unmount());
  }
});

test('Settings replaces an unavailable estimate after storage support returns', async () => {
  const { root, rootElement } = await renderSettings(undefined, { supported: false });
  const request = deferred();
  let estimateCalls = 0;

  try {
    assert.ok(
      rootElement.querySelector('[data-testid="status-storage-estimate-unavailable"]'),
      'Settings initially reports that storage estimates are unavailable',
    );

    await click(rootElement.querySelector('[data-testid="link-nav-mixer"]'));
    await waitFor(() => rootElement.querySelector('[data-testid="link-nav-mixer"]')?.classList.contains('active'), 'Mixer view active');

    Object.defineProperty(dom.window.navigator, 'storage', {
      configurable: true,
      value: {
        estimate: () => {
          estimateCalls++;
          return request.promise;
        },
      },
    });

    await click(rootElement.querySelector('[data-testid="link-nav-settings"]'));
    await waitFor(
      () => estimateCalls === 1 && rootElement.querySelector('[data-testid="status-storage-estimate-loading"]'),
      'a fresh estimate request when Settings is reopened',
    );
    request.resolve({ usage: 768, quota: 4096 });

    await waitFor(
      () => rootElement.querySelector('[data-testid="status-storage-estimate-value"]')?.textContent.includes('About 768 B used'),
      'the recovered storage estimate',
    );
    assert.equal(
      rootElement.querySelector('[data-testid="status-storage-estimate-unavailable"]'),
      null,
      'the successful estimate replaces the unavailable message',
    );
  } finally {
    await React.act(async () => root.unmount());
  }
});

test('Settings ignores an estimate that resolves after leaving and shows the next reading', async () => {
  const requests = [deferred(), deferred()];
  let estimateCalls = 0;
  Object.defineProperty(dom.window.navigator, 'storage', {
    configurable: true,
    value: {
      estimate: () => {
        const request = requests[estimateCalls++];
        assert.ok(request, 'Settings only requests the expected estimates');
        return request.promise;
      },
    },
  });

  history.replaceState(null, '', '/settings');
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);

  try {
    await React.act(async () => root.render(React.createElement(App)));
    await waitFor(
      () => estimateCalls === 1 && rootElement.querySelector('[data-testid="status-storage-estimate-loading"]'),
      'the first pending browser storage estimate',
    );

    await click(rootElement.querySelector('[data-testid="link-nav-mixer"]'));
    await waitFor(() => rootElement.querySelector('[data-testid="link-nav-mixer"]')?.classList.contains('active'), 'Mixer view active');
    requests[0].resolve({ usage: 256, quota: 1024 });
    await React.act(async () => requests[0].promise);
    assert.ok(rootElement.querySelector('[data-testid="link-nav-mixer"]')?.classList.contains('active'), 'the inactive Settings request does not change the current route');

    await click(rootElement.querySelector('[data-testid="link-nav-settings"]'));
    await waitFor(
      () => estimateCalls === 2 && rootElement.querySelector('[data-testid="status-storage-estimate-loading"]'),
      'a new estimate request when Settings reopens',
    );
    assert.equal(rootElement.querySelector('[data-testid="status-storage-estimate-value"]'), null, 'the late old estimate is not shown while the new estimate loads');

    requests[1].resolve({ usage: 768, quota: 2048 });
    await waitFor(
      () => rootElement.querySelector('[data-testid="status-storage-estimate-value"]')?.textContent.includes('About 768 B used'),
      'the newer browser storage estimate',
    );
    assert.equal(rootElement.querySelector('[data-testid="status-storage-estimate-value"]').textContent.includes('About 256 B used'), false, 'only the newer estimate is shown');
  } finally {
    await React.act(async () => root.unmount());
  }
});

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}
