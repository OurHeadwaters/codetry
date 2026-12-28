import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { test, before, after, afterEach } from 'node:test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
process.env.PORT ??= '4176';
process.env.BASE_PATH ??= '/';
process.env.VITE_PUBLIC_MIXER_MODE = '1';

const memoryStorage = new Map();
const localStorageMock = {
  getItem: (key) => (memoryStorage.has(key) ? memoryStorage.get(key) : null),
  setItem: (key, value) => { memoryStorage.set(key, String(value)); },
  removeItem: (key) => { memoryStorage.delete(key); },
  clear: () => { memoryStorage.clear(); },
  key: (index) => [...memoryStorage.keys()][index] ?? null,
  get length() { return memoryStorage.size; },
};
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: localStorageMock });
const windowListeners = new Map();
globalThis.window = {
  localStorage: localStorageMock,
  indexedDB: globalThis.indexedDB,
  addEventListener: (type, fn) => { windowListeners.set(type, fn); },
  removeEventListener: (type) => { windowListeners.delete(type); },
  dispatchEvent: (event) => { windowListeners.get(event?.type)?.(event); return true; },
};

const { createServer } = await import('vite');
const vite = await createServer({
  define: { 'import.meta.env.VITE_PUBLIC_MIXER_MODE': JSON.stringify('1') },
  configFile: path.join(packageRoot, 'vite.config.ts'),
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
});
const { contentRepository, newSongProject } = await vite.ssrLoadModule('/src/lib/content-repository.ts');

const SEED_FLAG = 'aquifer-content-default-songs-seeded-v1';
const originalFetch = globalThis.fetch;
let manifestResponse = null;
let requestedUrls = [];

function mockManifestWith(payload) {
  manifestResponse = payload === null
    ? new Response('not found', { status: 404 })
    : new Response(JSON.stringify(payload), { status: 200, headers: { 'content-type': 'application/json' } });
}

before(() => {
  globalThis.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input?.url ?? String(input);
    requestedUrls.push(url);
    if (url.endsWith('/default-songs/index.json')) return manifestResponse;
    throw new Error('Unexpected network fetch during seed test: ' + url);
  };
});

afterEach(async () => {
  manifestResponse = null;
  requestedUrls = [];
  await contentRepository.clear();
  localStorageMock.clear();
});

after(async () => {
  globalThis.fetch = originalFetch;
  await vite.close();
});

const sampleManifest = [
  {
    id: 'default-alpha',
    title: 'Alpha MP3',
    album: 'CODETRY',
    creator: 'Test Artist',
    audioPath: 'default-songs/alpha.mp3',
    audioName: 'Alpha MP3.mp3',
    inPlaylist: true,
  },
  {
    id: 'default-beta',
    title: 'Beta MP4',
    videoPath: 'default-songs/beta.mp4',
    videoName: 'Beta MP4.mp4',
    inPlaylist: false,
  },
];

test('ensureDefaultSongs seeds metadata-only stream entries without downloading media files', async () => {
  mockManifestWith(sampleManifest);
  const seeded = await contentRepository.ensureDefaultSongs();
  assert.equal(seeded.length, 2, 'both manifest songs are seeded');
  assert.equal(localStorageMock.getItem(SEED_FLAG), '1', 'seed flag is recorded');
  assert.deepEqual(requestedUrls, ['/default-songs/index.json'], 'only the JSON manifest is fetched, never MP3/MP4 bytes');

  const loaded = await contentRepository.load();
  assert.equal(loaded.songs.length, 2);
  const alpha = loaded.songs.find(s => s.id === 'default-alpha');
  const beta = loaded.songs.find(s => s.id === 'default-beta');
  assert.equal(alpha.audio, null, 'no MP3 blob stored on device');
  assert.equal(alpha.streamAudioUrl, '/default-songs/alpha.mp3');
  assert.equal(alpha.inPlaylist, true);
  assert.equal(alpha.playlistOrder, 0);
  assert.equal(alpha.creator, 'Test Artist');
  assert.equal(beta.video, null, 'no MP4 blob stored on device');
  assert.equal(beta.streamVideoUrl, '/default-songs/beta.mp4');
  assert.equal(beta.inPlaylist, false);
  assert.equal(beta.playlistOrder, 1);
});

test('ensureDefaultSongs never re-seeds after removal or contentRepository.clear()', async () => {
  mockManifestWith(sampleManifest);
  await contentRepository.ensureDefaultSongs();
  assert.equal((await contentRepository.load()).songs.length, 2);

  // User clears library (or removes all songs) -> clear() records the flag so defaults do not come back.
  await contentRepository.clear();
  assert.equal(localStorageMock.getItem(SEED_FLAG), '1');
  requestedUrls = [];
  const second = await contentRepository.ensureDefaultSongs();
  assert.deepEqual(second, []);
  assert.equal((await contentRepository.load()).songs.length, 0, 'library stays empty after clear');
  assert.deepEqual(requestedUrls, [], 'no manifest refetch once seeding is complete');

  // Even if a caller removed the flag by hand, an already-handled DB is protected once flag is set again.
  await contentRepository.ensureDefaultSongs();
  assert.equal((await contentRepository.load()).songs.length, 0);
});

test('ensureDefaultSongs leaves a non-empty user library untouched', async () => {
  await contentRepository.clear();
  localStorageMock.clear();
  const mine = newSongProject();
  mine.title = 'My own upload';
  mine.audio = new Blob(['my audio'], { type: 'audio/mpeg' });
  await contentRepository.saveSong(mine);

  mockManifestWith(sampleManifest);
  const seeded = await contentRepository.ensureDefaultSongs();
  assert.deepEqual(seeded, [], 'defaults are not injected into an existing library');
  assert.equal(localStorageMock.getItem(SEED_FLAG), '1');
  const loaded = await contentRepository.load();
  assert.equal(loaded.songs.length, 1);
  assert.equal(loaded.songs[0].title, 'My own upload');
});

test('ensureDefaultSongs skips seeding when the manifest is unreachable and retries next time', async () => {
  await contentRepository.clear();
  localStorageMock.clear();
  mockManifestWith(null); // 404
  const failed = await contentRepository.ensureDefaultSongs();
  assert.deepEqual(failed, []);
  assert.equal(localStorageMock.getItem(SEED_FLAG), null, 'unreachable manifest must not mark as seeded');
  assert.equal((await contentRepository.load()).songs.length, 0);

  mockManifestWith(sampleManifest); // reachable again
  const retry = await contentRepository.ensureDefaultSongs();
  assert.equal(retry.length, 2, 'next successful manifest fetch seeds normally');
  assert.equal(localStorageMock.getItem(SEED_FLAG), '1');
});
