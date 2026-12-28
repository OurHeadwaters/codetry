import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { JSDOM } from 'jsdom';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Public mode is the default (VITE_PUBLIC_MIXER_MODE is intentionally unset here).
delete process.env.VITE_PUBLIC_MIXER_MODE;

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
process.env.PORT ??= '4179';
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
globalThis.dispatchEvent = dom.window.dispatchEvent.bind(dom.window);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
dom.window.indexedDB = globalThis.indexedDB;
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: dom.window.localStorage });
dom.window.confirm = () => true;

const SEED_FLAG = 'aquifer-content-default-songs-seeded-v1';
const seedManifest = [
  {
    id: 'seed-public-one',
    title: 'Public Seed One',
    album: 'CODETRY',
    creator: 'Bobbie Parr',
    audioPath: 'default-songs/seed-one.mp3',
    audioName: 'seed-one.mp3',
    inPlaylist: true,
  },
  {
    id: 'seed-public-two',
    title: 'Public Seed Two',
    album: 'CODETRY',
    creator: 'Bobbie Parr',
    audioPath: 'default-songs/seed-two.mp3',
    audioName: 'seed-two.mp3',
    inPlaylist: false,
  },
];

let manifestFetchCount = 0;
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input?.url;
  if (typeof url === 'string' && url.includes('default-songs/index.json')) {
    manifestFetchCount += 1;
    return new Response(JSON.stringify(seedManifest), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  if (typeof url === 'string' && url.startsWith('http://localhost/default-songs/')) {
    // Media streams must never be downloaded during metadata-only seeding.
    throw new Error(`Unexpected media download during seed: ${url}`);
  }
  return realFetch ? realFetch(input, init) : { ok: false, json: async () => [] };
};

const { createServer } = await import('vite');
const vite = await createServer({
  configFile: path.join(packageRoot, 'vite.config.ts'),
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
});
const { default: App } = await vite.ssrLoadModule('/src/App.tsx');
const { contentRepository } = await vite.ssrLoadModule('/src/lib/content-repository.ts');
const { repository } = await vite.ssrLoadModule('/src/lib/repository.ts');
const React = await import('react');
const { createRoot } = await import('react-dom/client');

after(async () => {
  globalThis.fetch = realFetch;
  await repository.clear();
  await contentRepository.clear();
  await vite.close();
  dom.window.close();
});

async function waitFor(predicate, description) {
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    let matched = false;
    await React.act(async () => {
      await new Promise(resolve => setTimeout(resolve, 15));
      matched = await predicate();
    });
    if (matched) return;
  }
  assert.fail(`Timed out waiting for ${description}`);
}

async function click(element) {
  assert.ok(element, 'expected control is present');
  await React.act(async () => {
    element.click();
  });
}

async function settle(ms = 120) {
  await React.act(async () => {
    await new Promise(resolve => setTimeout(resolve, ms));
  });
}

test('public shell exposes only Mixer and Settings, seeds metadata only once, and never re-seeds after delete or clear', async () => {
  await repository.clear();
  await contentRepository.clear();
  localStorage.removeItem(SEED_FLAG);
  // contentRepository.clear() sets the seed flag; reset it to simulate a brand-new visitor.
  localStorage.removeItem(SEED_FLAG);
  history.replaceState(null, '', '/');
  manifestFetchCount = 0;

  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  try {
    await React.act(async () => {
      root.render(React.createElement(App));
    });
    await waitFor(
      () => rootElement.querySelector('[data-testid="media-track-seed-public-one"]')
        && rootElement.querySelector('[data-testid="media-track-seed-public-two"]'),
      'both metadata-only default tracks on a pristine first load',
    );

    assert.equal(localStorage.getItem(SEED_FLAG), '1', 'seeding flag is recorded');
    assert.equal(manifestFetchCount, 1, 'manifest fetched once on first seed');

    const storedAfterSeed = await contentRepository.load();
    assert.equal(storedAfterSeed.songs.length, 2, 'two default tracks seeded');
    for (const song of storedAfterSeed.songs) {
      assert.equal(song.audio, null, 'no audio bytes forced into IndexedDB');
      assert.equal(song.video, null, 'no video bytes forced into IndexedDB');
      assert.ok(song.streamAudioUrl?.startsWith('/default-songs/'), 'track points at its streaming URL');
    }

    const navLinks = [...rootElement.querySelectorAll('.nav-list a')];
    assert.deepEqual(
      navLinks.map(a => a.getAttribute('href')),
      ['/', '/settings'],
      'navigation links are only Mixer and Settings',
    );
    assert.ok(rootElement.querySelector('[data-testid="link-codetry-home"]'), 'CODETRY brand link present');

    const eyebrow = rootElement.querySelector('.content .eyebrow')?.textContent ?? '';
    assert.ok(eyebrow.includes('CODETRY'), `Mixer renders public eyebrow (got: ${eyebrow})`);

    // Settings exposes only the six public cards and no owner-only panels or strings.
    await click(rootElement.querySelector('[data-testid="link-nav-settings"]'));
    await waitFor(
      () => rootElement.querySelector('[data-testid="panel-browser-storage-estimate"]'),
      'Settings storage estimate card',
    );
    await settle();
    const settingsHeadings = [...rootElement.querySelectorAll('.settings-grid h2')].map(h => h.textContent.trim());
    assert.deepEqual(settingsHeadings, [
      'Bring in a backup',
      'Take your work with you',
      'Browser storage estimate',
      'Use CODETRY offline',
      'Private by default',
      'Clear this workspace',
    ]);
    assert.equal(rootElement.querySelector('[data-testid="panel-material-recovery"]'), null, 'no material recovery panel');
    assert.equal(rootElement.querySelector('[data-testid="text-no-preserved-imports"]'), null, 'no preserved imports block');
    assert.equal(rootElement.querySelector('[data-testid="text-backup-content-summary"]'), null, 'no writing/review summary in preview');
    const settingsText = rootElement.querySelector('.content')?.textContent ?? '';
    for (const forbidden of ['KITT', 'Headwaters', 'manuscript', 'Clerk', 'Replit', 'Imports to review']) {
      assert.ok(!settingsText.includes(forbidden), `Settings must not mention ${forbidden}`);
    }

    // Delete a single default track in the Mixer UI; it must stay deleted across remounts.
    await click(rootElement.querySelector('[data-testid="link-nav-mixer"]'));
    await waitFor(
      () => rootElement.querySelector('[data-testid="media-track-seed-public-two"]'),
      'Mixer reopens with seeded tracks',
    );
    await click(rootElement.querySelector('[data-testid="button-delete-track-seed-public-two"]'));
    await waitFor(
      async () => !(await contentRepository.load()).songs.some(s => s.id === 'seed-public-two')
        && !rootElement.querySelector('[data-testid="media-track-seed-public-two"]'),
      'single track deletion',
    );
    assert.equal(localStorage.getItem(SEED_FLAG), '1', 'deleting one track keeps seed flag set');

    await React.act(async () => root.unmount());
    history.replaceState(null, '', '/');
    const root2 = createRoot(rootElement);
    try {
      await React.act(async () => {
        root2.render(React.createElement(App));
      });
      await waitFor(
        () => rootElement.querySelector('[data-testid="media-track-seed-public-one"]'),
        'remaining track after remount',
      );
      await settle(200);
      const afterRemount = await contentRepository.load();
      assert.deepEqual(afterRemount.songs.map(s => s.id), ['seed-public-one'], 'deleted default track never re-seeds');
      assert.equal(manifestFetchCount, 1, 'manifest is not even fetched once the seed flag is set');

      // Clear the workspace through Settings UI; defaults must not return.
      await click(rootElement.querySelector('[data-testid="link-nav-settings"]'));
      await waitFor(
        () => rootElement.querySelector('[data-testid="button-clear-workspace"]'),
        'Clear local data button',
      );
      await click(rootElement.querySelector('[data-testid="button-clear-workspace"]'));
      await waitFor(
        () => rootElement.querySelector('[data-testid="button-confirm-clear"]'),
        'clear confirmation dialog',
      );
      await click(rootElement.querySelector('[data-testid="button-confirm-clear"]'));
      await waitFor(
        async () => (await contentRepository.load()).songs.length === 0
          && rootElement.querySelector('[data-testid="status-toast"]')?.textContent === 'Local workspace cleared',
        'workspace cleared and toast shown',
      );
      assert.equal(localStorage.getItem(SEED_FLAG), '1', 'clearing sets the no-reseed flag');

      await click(rootElement.querySelector('[data-testid="link-nav-mixer"]'));
      await waitFor(
        () => rootElement.querySelector('[aria-label="Media library and mixer"] .list-head .row-meta')?.textContent?.includes('0 active · 0 archived'),
        'Mixer shows an empty library after clear',
      );
      await settle(200);
      assert.equal((await contentRepository.load()).songs.length, 0, 'library remains empty on Mixer revisit');
      assert.equal(manifestFetchCount, 1, 'manifest never refetched after clear');
    } finally {
      await React.act(async () => root2.unmount());
    }
  } catch (error) {
    try {
      await React.act(async () => root.unmount());
    } catch {
      // Ignore unmount errors when surfacing the original assertion failure.
    }
    throw error;
  }
  rootElement.replaceChildren();
});
