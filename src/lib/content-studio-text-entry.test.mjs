import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { test, after } from 'node:test';
import { JSDOM } from 'jsdom';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
process.env.PORT ??= '4176';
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
const { contentRepository, newSongProject } = await vite.ssrLoadModule('/src/lib/content-repository.ts');
const React = await import('react');
const { createRoot } = await import('react-dom/client');

after(async () => {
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
      matched = await predicate();
    });
    if (matched) return;
  }
  assert.fail(`Timed out waiting for ${description}`);
}

function setTextareaValue(textarea, value) {
  const setter = Object.getOwnPropertyDescriptor(textarea.constructor.prototype, 'value').set;
  setter.call(textarea, value);
  textarea.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
}

test('Content Studio keeps lyrics editable while saving and omits the KITT stream', async () => {
  await contentRepository.clear();
  const song = newSongProject();
  song.title = 'Text entry test';
  song.lyrics = 'Existing lyrics';
  song.audio = new Blob(['test audio'], { type: 'audio/mpeg' });
  song.audioName = 'test.mp3';
  await contentRepository.saveSong(song);
  const savedConversation = {
    id: 'retained-kitt-history',
    role: 'you',
    text: 'Keep this saved history.',
    createdAt: '2026-01-01T00:00:00.000Z',
    sources: [],
  };
  await contentRepository.saveEntry(savedConversation);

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
    await waitFor(() => rootElement.textContent.includes('Text entry test'), 'the saved media track');

    assert.equal(rootElement.querySelector('[data-testid="input-kitt-thought"]'), null, 'the nonworking KITT stream is removed from Content Studio');
    assert.equal(rootElement.textContent.includes('KITT · private stream'), false);
    assert.deepEqual((await contentRepository.load()).kittEntries, [savedConversation], 'removing the stream does not delete saved KITT history');

    const lyricsInput = rootElement.querySelector(`[data-testid="input-lyrics-${song.id}"]`);
    assert.ok(lyricsInput, 'track lyrics field is present');
    await React.act(async () => {
      lyricsInput.focus();
      setTextareaValue(lyricsInput, 'New lyrics that remain visible while saving');
    });
    assert.equal(lyricsInput.value, 'New lyrics that remain visible while saving');

    await waitFor(async () => {
      const saved = await contentRepository.load();
      return saved.songs.find(item => item.id === song.id)?.lyrics === 'New lyrics that remain visible while saving';
    }, 'the updated lyrics to save locally');
    assert.equal(lyricsInput.value, 'New lyrics that remain visible while saving');
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
  }
});
