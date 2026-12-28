import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { test, after } from 'node:test';
import { JSDOM } from 'jsdom';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
process.env.PORT ??= '4177';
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

class TestBroadcastChannel extends dom.window.EventTarget {
  static channels = new Set();

  constructor(name) {
    super();
    this.name = name;
    TestBroadcastChannel.channels.add(this);
  }

  postMessage(data) {
    for (const channel of TestBroadcastChannel.channels) {
      if (channel !== this && channel.name === this.name) {
        channel.dispatchEvent(new dom.window.MessageEvent('message', { data }));
      }
    }
  }

  close() {
    TestBroadcastChannel.channels.delete(this);
  }
}
globalThis.BroadcastChannel = TestBroadcastChannel;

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
const { createBackup, repository } = await vite.ssrLoadModule('/src/lib/repository.ts');
const { createBackupArchive, readBackupArchive } = await vite.ssrLoadModule('/src/lib/backup-archive.ts');
const validation = await vite.ssrLoadModule('/src/lib/import-validation.ts');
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

test('Content Studio refreshes a mounted playlist cover and releases its previous URL', async () => {
  await contentRepository.clear();
  const song = newSongProject();
  song.title = 'Workout cover replacement';
  song.audio = new Blob(['test audio'], { type: 'audio/mpeg' });
  song.audioName = 'workout.mp3';
  song.cover = new Blob(['original cover'], { type: 'image/png' });
  song.coverName = 'original.png';
  song.inPlaylist = true;
  await contentRepository.saveSong(song);

  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  const createdUrls = [];
  const revokedUrls = [];
  let nextUrl = 0;
  URL.createObjectURL = () => {
    const url = `blob:playlist-cover-${++nextUrl}`;
    createdUrls.push(url);
    return url;
  };
  URL.revokeObjectURL = url => revokedUrls.push(url);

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
    await waitFor(
      () => rootElement.querySelector(`[data-testid="playlist-cover-${song.id}"]`),
      'the initial playlist cover',
    );

    const playlistCover = () => rootElement.querySelector(`[data-testid="playlist-cover-${song.id}"]`);
    const previousUrl = playlistCover().getAttribute('src');
    assert.ok(previousUrl, 'the initial thumbnail has an object URL');

    const track = rootElement.querySelector(`[data-testid="media-track-${song.id}"]`);
    track.querySelector('.track-details summary').click();
    assert.equal(track.querySelector('details').open, true, 'artwork controls are open');

    const coverInput = rootElement.querySelector(`[data-testid="input-cover-${song.id}"]`);
    const replacement = new File(['replacement cover'], 'replacement.png', { type: 'image/png' });
    Object.defineProperty(coverInput, 'files', { configurable: true, get: () => [replacement] });
    await React.act(async () => {
      coverInput.dispatchEvent(new Event('change', { bubbles: true }));
    });

    await waitFor(
      () => playlistCover()?.getAttribute('src') !== previousUrl
        && revokedUrls.includes(previousUrl),
      'the new playlist cover URL and cleanup of the previous URL',
    );
    assert.notEqual(playlistCover().getAttribute('src'), previousUrl, 'the mounted playlist shows the replacement cover');
    assert.ok(createdUrls.includes(playlistCover().getAttribute('src')), 'the replacement thumbnail uses a new object URL');
    assert.ok(revokedUrls.includes(previousUrl), 'the old thumbnail URL was revoked');
    const saved = await contentRepository.load();
    const savedSong = saved.songs.find(item => item.id === song.id);
    assert.equal(savedSong?.coverName, 'replacement.png', 'the replacement cover was saved to the track');
    assert.equal(await savedSong.cover.text(), 'replacement cover', 'the saved track contains the replacement image');
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  }
});

test('a song can be removed from the playlist without deleting its saved track', async () => {
  await contentRepository.clear();
  const song = newSongProject();
  song.id = 'remove-from-playlist-only';
  song.title = 'Keep this saved song';
  song.audio = new Blob(['saved original audio'], { type: 'audio/mpeg' });
  song.audioName = 'keep-this-song.mp3';
  song.inPlaylist = true;
  await contentRepository.saveSong(song);

  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  URL.createObjectURL = () => 'blob:playlist-remove';
  URL.revokeObjectURL = () => {};
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        notify: () => {},
      }));
    });
    await waitFor(
      () => rootElement.querySelector(`[data-testid="button-remove-from-playlist-${song.id}"]`),
      'the remove-from-playlist action',
    );

    await React.act(async () => {
      rootElement.querySelector(`[data-testid="button-remove-from-playlist-${song.id}"]`).click();
    });
    await waitFor(
      () => !rootElement.querySelector(`[data-testid="playlist-track-${song.id}"]`),
      'the song to leave the playlist',
    );

    const saved = (await contentRepository.load()).songs.find(item => item.id === song.id);
    assert.equal(saved?.inPlaylist, false, 'only playlist membership is cleared');
    assert.equal(saved?.title, 'Keep this saved song', 'the saved track remains in Your tracks');
    assert.equal(await saved.audio.text(), 'saved original audio', 'the original audio bytes remain unchanged');
    assert.ok(rootElement.querySelector(`[data-testid="media-track-${song.id}"]`), 'the track remains visible in the library');
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  }
});

test('a video-only song can extract its audio and join the workout playlist in one action', async () => {
  await contentRepository.clear();
  const song = newSongProject();
  song.id = 'video-song-add-to-playlist';
  song.title = 'Video song';
  song.video = new Blob(['source video'], { type: 'video/mp4' });
  song.videoName = 'video-song.mp4';
  const audioSong = newSongProject();
  audioSong.id = 'audio-song-add-to-playlist';
  audioSong.title = 'Audio song';
  audioSong.audio = new Blob(['saved song audio'], { type: 'audio/mpeg' });
  audioSong.audioName = 'audio-song.mp3';
  await contentRepository.saveSongs([song, audioSong]);

  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  URL.createObjectURL = () => 'blob:video-song';
  URL.revokeObjectURL = () => {};
  const extractionCalls = [];
  const notifications = [];
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: message => notifications.push(message),
        extractAudio: async file => {
          extractionCalls.push(file.name);
          return new Blob(['extracted song audio'], { type: 'audio/mpeg' });
        },
      }));
    });

    await waitFor(
      () => rootElement.querySelector(`[data-testid="media-track-${song.id}"]`)
        && rootElement.querySelector(`[data-testid="media-track-${audioSong.id}"]`),
      'the tracks in Your tracks',
    );
    const addButton = rootElement.querySelector(`[data-testid="button-playlist-${song.id}"]`);
    assert.ok(addButton, 'video-only tracks expose an add-to-playlist action');
    assert.equal(addButton.textContent, 'Extract audio + add to playlist');
    await React.act(async () => addButton.click());

    await waitFor(
      () => rootElement.querySelector(`[data-testid="playlist-track-${song.id}"]`)
        && rootElement.querySelector(`[data-testid="button-playlist-${song.id}"]`)?.textContent === 'Remove from playlist',
      'the extracted song in the workout playlist',
    );
    const audioAddButton = rootElement.querySelector(`[data-testid="button-playlist-${audioSong.id}"]`);
    assert.equal(audioAddButton.textContent, 'Add to playlist', 'saved MP3 tracks keep the direct playlist action');
    await React.act(async () => audioAddButton.click());
    await waitFor(
      () => rootElement.querySelector(`[data-testid="playlist-track-${audioSong.id}"]`),
      'the saved MP3 in the workout playlist',
    );

    const saved = (await contentRepository.load()).songs.find(item => item.id === song.id);
    assert.deepEqual(extractionCalls, ['video-song.mp4'], 'the source MP4 is passed to local audio extraction');
    assert.equal(saved?.inPlaylist, true, 'playlist membership is saved with the extracted track');
    assert.equal(await saved.sourceAudio.text(), 'extracted song audio', 'the extracted MP3 is retained on the source track');
    assert.equal((await contentRepository.load()).songs.find(item => item.id === audioSong.id)?.inPlaylist, true);
    assert.ok(notifications.some(message => message.includes('added to the workout playlist.')));
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  }
});

test('a failed video audio extraction leaves the MP4 unchanged and can be retried', async () => {
  await contentRepository.clear();
  const song = newSongProject();
  song.id = 'video-song-retry-playlist';
  song.title = 'Retry video song';
  song.video = new Blob(['original source video'], { type: 'video/mp4' });
  song.videoName = 'retry-video-song.mp4';
  await contentRepository.saveSong(song);

  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  URL.createObjectURL = () => 'blob:retry-video-song';
  URL.revokeObjectURL = () => {};
  const extractionCalls = [];
  const notifications = [];
  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: message => notifications.push(message),
        extractAudio: async file => {
          extractionCalls.push(file.name);
          if (extractionCalls.length === 1) throw new Error('Audio extraction failed.');
          return new Blob(['retried extracted audio'], { type: 'audio/mpeg' });
        },
      }));
    });
    await waitFor(
      () => rootElement.querySelector(`[data-testid="button-playlist-${song.id}"]`),
      'the video-only track playlist action',
    );

    const addButton = () => rootElement.querySelector(`[data-testid="button-playlist-${song.id}"]`);
    await React.act(async () => addButton().click());
    await waitFor(
      () => notifications.some(message => message.includes('Try adding it again.'))
        && addButton()?.textContent === 'Extract audio + add to playlist'
        && !addButton()?.disabled,
      'an actionable extraction error and a retryable playlist action',
    );

    let saved = (await contentRepository.load()).songs.find(item => item.id === song.id);
    assert.equal(saved?.inPlaylist, false, 'the failed extraction does not queue the song');
    assert.equal(await saved.video.text(), 'original source video', 'the original MP4 remains unchanged');
    assert.equal(saved.sourceAudio, null, 'failed extraction does not save partial audio');
    assert.equal(rootElement.querySelector(`[data-testid="playlist-track-${song.id}"]`), null);
    assert.ok(
      notifications.some(message => message.includes('The original MP4 is unchanged')
        && message.includes('not added to the workout playlist')
        && message.includes('Try adding it again.')),
      'the error explains that the original is safe, the song was not queued, and the user can retry',
    );

    await React.act(async () => addButton().click());
    await waitFor(
      () => rootElement.querySelector(`[data-testid="playlist-track-${song.id}"]`)
        && addButton()?.textContent === 'Remove from playlist',
      'the song to join the playlist after retry',
    );

    saved = (await contentRepository.load()).songs.find(item => item.id === song.id);
    assert.deepEqual(extractionCalls, ['retry-video-song.mp4', 'retry-video-song.mp4']);
    assert.equal(saved?.inPlaylist, true, 'the successful retry adds the song to the playlist');
    assert.equal(await saved.video.text(), 'original source video', 'the successful retry also preserves the source MP4');
    assert.equal(await saved.sourceAudio.text(), 'retried extracted audio');
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  }
});

test('a restored layered mix keeps its MP3 player, download filename, and MP3 bytes', async () => {
  await repository.clear();
  await contentRepository.clear();
  const mix = newSongProject();
  mix.id = 'restored-layered-mix';
  mix.title = 'Morning Current + 2 soundbites';
  mix.audio = new Blob(['restored rendered MP3'], { type: 'audio/mpeg' });
  mix.audioName = 'morning-current-layered.mp3';
  mix.mixInstructions = 'Instrumental starts at 0:00.';
  mix.mixLayerBaseId = 'restored-instrumental';
  mix.mixLayerBaseTitle = 'Morning Current';
  mix.mixLayerSourceIds = ['restored-bite-one', 'restored-bite-two'];
  mix.mixLayerSourceTitles = ['Carry the Light', 'Find the Shore'];
  mix.mixLayerStartSeconds = [0, 9];
  await contentRepository.saveSong(mix);
  const backup = createBackup(
    { references: [], books: [], socials: [], preservedImports: [] },
    await contentRepository.exportSongs(),
  );

  await repository.clear();
  await contentRepository.clear();
  const validated = validation.validateBackup(JSON.stringify(backup));
  assert.deepEqual(await repository.importWorkspace(validated), { imported: 1, skipped: 0 });

  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  const blobsByUrl = new Map();
  let nextUrl = 0;
  URL.createObjectURL = blob => {
    const url = `blob:restored-mix-${++nextUrl}`;
    blobsByUrl.set(url, blob);
    return url;
  };
  URL.revokeObjectURL = () => {};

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
    await waitFor(
      () => rootElement.querySelector(`[data-testid="link-download-mp3-${mix.id}"]`)
        && rootElement.querySelector(`[data-testid="media-track-${mix.id}"] audio`),
      'the restored mix player and download link',
    );

    const track = rootElement.querySelector(`[data-testid="media-track-${mix.id}"]`);
    const player = track.querySelector('audio');
    const download = track.querySelector(`[data-testid="link-download-mp3-${mix.id}"]`);
    assert.ok(player, 'the restored mix has an MP3 player in Your tracks');
    assert.equal(download.getAttribute('download'), mix.audioName);
    assert.equal(download.getAttribute('href'), player.getAttribute('src'));
    const downloadedBlob = blobsByUrl.get(download.getAttribute('href'));
    assert.equal(downloadedBlob.type, 'audio/mpeg');
    assert.equal(await downloadedBlob.text(), 'restored rendered MP3');
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  }
});

test('playlist order survives a ZIP backup restore and controls continuous playback', async () => {
  await contentRepository.clear();
  const first = newSongProject();
  first.id = 'playlist-loop-first';
  first.title = 'First track';
  first.audio = new Blob(['first track audio'], { type: 'audio/mpeg' });
  first.audioName = 'first.mp3';
  first.inPlaylist = true;
  first.createdAt = '2026-01-01T00:00:00.000Z';
  const last = newSongProject();
  last.id = 'playlist-loop-last';
  last.title = 'Last track';
  last.audio = new Blob(['last track audio'], { type: 'audio/mpeg' });
  last.audioName = 'last.mp3';
  last.inPlaylist = true;
  last.createdAt = '2026-01-02T00:00:00.000Z';
  await contentRepository.saveSongs([first, last]);

  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  const originalPlay = dom.window.HTMLMediaElement.prototype.play;
  let nextUrl = 0;
  let playCalls = 0;
  URL.createObjectURL = () => `blob:playlist-loop-${++nextUrl}`;
  URL.revokeObjectURL = () => {};
  dom.window.HTMLMediaElement.prototype.play = () => {
    playCalls++;
    return Promise.resolve();
  };

  const rootElement = document.getElementById('root');
  let root = createRoot(rootElement);
  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
      }));
    });
    const playlistIds = () => [...rootElement.querySelectorAll('.playlist-track')].map(track =>
      track.getAttribute('data-testid').replace('playlist-track-', ''),
    );
    await waitFor(() => playlistIds().join(',') === `${first.id},${last.id}`, 'the initial creation order');
    await React.act(async () => {
      rootElement.querySelector(`[data-testid="button-playlist-later-${first.id}"]`).click();
    });
    await waitFor(() => playlistIds().join(',') === `${last.id},${first.id}`, 'the moved track later in the queue');
    await React.act(async () => {
      rootElement.querySelector(`[data-testid="button-playlist-earlier-${first.id}"]`).click();
    });
    await waitFor(() => playlistIds().join(',') === `${first.id},${last.id}`, 'the moved track earlier in the queue');
    await React.act(async () => {
      rootElement.querySelector(`[data-testid="button-playlist-later-${first.id}"]`).click();
    });
    await waitFor(() => playlistIds().join(',') === `${last.id},${first.id}`, 'the final selected order');

    const saved = (await contentRepository.load()).songs;
    assert.equal(saved.find(song => song.id === last.id)?.playlistOrder, 0, 'the first selected track has order zero in local storage');
    assert.equal(saved.find(song => song.id === first.id)?.playlistOrder, 1, 'the second selected track has order one in local storage');

    const archive = await createBackupArchive(
      await repository.load(),
      (await contentRepository.load()).songs,
    );
    await repository.clear();
    const preview = await readBackupArchive(archive);
    assert.deepEqual(
      Object.fromEntries(preview.decodedSongs.map(song => [song.id, song.playlistOrder])),
      { [first.id]: 1, [last.id]: 0 },
      'the exported tracks retain the chosen positions',
    );
    assert.deepEqual(
      await repository.importWorkspace(preview.data, preview.decodedSongs),
      { imported: 2, skipped: 0 },
      'the ZIP backup restores both playlist tracks',
    );

    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
    root = createRoot(rootElement);
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
      }));
    });
    await waitFor(() => playlistIds().join(',') === `${last.id},${first.id}`, 'the selected order after ZIP restore');

    const player = rootElement.querySelector('[data-testid="playlist-audio-player"]');
    await React.act(async () => {
      rootElement.querySelector(`[data-testid="button-play-playlist-${last.id}"]`).click();
    });
    assert.equal(player.getAttribute('data-current-song'), last.id, 'the first selected track is playable');
    await React.act(async () => player.dispatchEvent(new Event('ended')));
    await waitFor(() => player.getAttribute('data-current-song') === first.id, 'continuous playback to advance in the selected order');
    const callsBeforeEnd = playCalls;
    await React.act(async () => player.dispatchEvent(new Event('ended')));
    await waitFor(() => player.getAttribute('data-current-song') === last.id, 'the playlist to restart from its selected first track');
    assert.equal(playCalls, callsBeforeEnd + 1, 'the selected first track automatically starts again');
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    dom.window.HTMLMediaElement.prototype.play = originalPlay;
  }
});

test('restoring tracks around the playing song keeps its source and advances in the restored order', async () => {
  await contentRepository.clear();
  const current = newSongProject();
  Object.assign(current, {
    id: 'playlist-restore-current',
    title: 'Current track',
    audio: new Blob(['current track audio'], { type: 'audio/mpeg' }),
    audioName: 'current.mp3',
    inPlaylist: true,
    playlistOrder: 1,
    createdAt: '2026-03-02T00:00:00.000Z',
  });
  await contentRepository.saveSong(current);

  const restoredBefore = newSongProject();
  Object.assign(restoredBefore, {
    id: 'playlist-restore-before',
    title: 'Restored before',
    audio: new Blob(['restored before audio'], { type: 'audio/mpeg' }),
    audioName: 'restored-before.mp3',
    inPlaylist: true,
    playlistOrder: 0,
    createdAt: '2026-03-01T00:00:00.000Z',
  });
  const restoredAfter = newSongProject();
  Object.assign(restoredAfter, {
    id: 'playlist-restore-after',
    title: 'Restored after',
    audio: new Blob(['restored after audio'], { type: 'audio/mpeg' }),
    audioName: 'restored-after.mp3',
    inPlaylist: true,
    playlistOrder: 2,
    createdAt: '2026-03-03T00:00:00.000Z',
  });
  const archive = await createBackupArchive(
    { references: [], books: [], socials: [], preservedImports: [] },
    [restoredBefore, restoredAfter],
  );
  const preview = await readBackupArchive(archive);

  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  const originalPlay = dom.window.HTMLMediaElement.prototype.play;
  let nextUrl = 0;
  let playCalls = 0;
  let restoreNotifier;
  URL.createObjectURL = () => `blob:playlist-restore-${++nextUrl}`;
  URL.revokeObjectURL = () => {};
  dom.window.HTMLMediaElement.prototype.play = () => {
    playCalls++;
    return Promise.resolve();
  };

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
    const playlistIds = () => [...rootElement.querySelectorAll('.playlist-track')].map(track =>
      track.getAttribute('data-testid').replace('playlist-track-', ''),
    );
    await waitFor(() => playlistIds().join(',') === current.id, 'the initial one-track playlist');

    const player = rootElement.querySelector('[data-testid="playlist-audio-player"]');
    await React.act(async () => {
      rootElement.querySelector(`[data-testid="button-play-playlist-${current.id}"]`).click();
    });
    await waitFor(
      () => rootElement.querySelector(`[data-testid="playlist-track-${current.id}"]`)?.textContent.includes('Playing'),
      'the current track to begin playing',
    );
    const currentSource = player.getAttribute('src');
    const playCallsBeforeRestore = playCalls;

    assert.deepEqual(
      await repository.importWorkspace(preview.data, preview.decodedSongs),
      { imported: 2, skipped: 0 },
      'the archive adds one track before and one after the current track',
    );
    // A restore in another tab broadcasts to the mounted Content Studio tab.
    if (typeof BroadcastChannel === 'function') {
      restoreNotifier = new BroadcastChannel('aquifer-content-song-changes');
      restoreNotifier.postMessage({
        type: 'songs-changed',
        changedAt: new Date().toISOString(),
      });
    } else {
      window.dispatchEvent(new StorageEvent('storage', {
        key: 'aquifer-content-song-changes',
        newValue: JSON.stringify({
          type: 'songs-changed',
          changedAt: new Date().toISOString(),
        }),
      }));
    }
    await waitFor(
      () => playlistIds().join(',') === `${restoredBefore.id},${current.id},${restoredAfter.id}`,
      'the restored tracks around the current song',
    );

    assert.equal(player.getAttribute('data-current-song'), current.id, 'restore keeps the current song selected');
    assert.equal(player.getAttribute('src'), currentSource, 'restore keeps the current audio source selected');
    assert.equal(playCalls, playCallsBeforeRestore, 'refreshing the playlist does not restart playback');
    assert.ok(
      rootElement.querySelector(`[data-testid="playlist-track-${current.id}"]`).textContent.includes('Playing'),
      'the current song remains marked as playing after restore',
    );

    await React.act(async () => player.dispatchEvent(new Event('ended')));
    await waitFor(
      () => player.getAttribute('data-current-song') === restoredAfter.id,
      'playback to advance to the next track in the restored order',
    );
    assert.deepEqual(
      (await contentRepository.load()).songs
        .filter(song => song.inPlaylist)
        .sort((a, b) => a.playlistOrder - b.playlistOrder)
        .map(song => song.id),
      [restoredBefore.id, current.id, restoredAfter.id],
      'the order used for playback matches the locally saved queue',
    );
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
    restoreNotifier?.close();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    dom.window.HTMLMediaElement.prototype.play = originalPlay;
  }
});

test('replacing the playing song audio keeps its current source until playback switches tracks', async () => {
  await contentRepository.clear();
  const song = newSongProject();
  Object.assign(song, {
    id: 'playlist-replace-playing-audio',
    title: 'Playing track',
    audio: new Blob(['original track audio'], { type: 'audio/mpeg' }),
    audioName: 'playing.mp3',
    inPlaylist: true,
  });
  await contentRepository.saveSong(song);

  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  const originalPlay = dom.window.HTMLMediaElement.prototype.play;
  const createdUrls = new Map();
  const revokedUrls = [];
  let nextUrl = 0;
  let playCalls = 0;
  URL.createObjectURL = blob => {
    const url = `blob:playlist-replaced-audio-${++nextUrl}`;
    createdUrls.set(url, blob);
    return url;
  };
  URL.revokeObjectURL = url => revokedUrls.push(url);
  dom.window.HTMLMediaElement.prototype.play = () => {
    playCalls++;
    return Promise.resolve();
  };

  const rootElement = document.getElementById('root');
  const root = createRoot(rootElement);
  let changeNotifier;
  try {
    await React.act(async () => {
      root.render(React.createElement(ContentStudio, {
        workspace: {},
        onOpenSource: () => {},
        notify: () => {},
      }));
    });
    await waitFor(
      () => rootElement.querySelector(`[data-testid="playlist-track-${song.id}"]`),
      'the song to appear in the playlist',
    );

    const player = rootElement.querySelector('[data-testid="playlist-audio-player"]');
    await React.act(async () => {
      rootElement.querySelector(`[data-testid="button-play-playlist-${song.id}"]`).click();
    });
    await waitFor(
      () => rootElement.querySelector(`[data-testid="playlist-track-${song.id}"]`)?.textContent.includes('Playing'),
      'the song to start playing',
    );
    const currentSource = player.getAttribute('src');
    assert.equal(await createdUrls.get(currentSource).text(), 'original track audio', 'the player uses the original saved audio');

    let currentTime = 23;
    Object.defineProperty(player, 'currentTime', {
      configurable: true,
      get: () => currentTime,
      set: value => { currentTime = value; },
    });
    const playCallsBeforeRefresh = playCalls;
    const replacementAudio = new Blob(['replacement track audio'], { type: 'audio/mpeg' });
    const replacement = { ...song, audio: replacementAudio, audioName: 'playing-replacement.mp3' };

    await React.act(async () => {
      await contentRepository.saveSong(replacement);
      changeNotifier = new BroadcastChannel('aquifer-content-song-changes');
      changeNotifier.postMessage({
        type: 'songs-changed',
        changedAt: new Date().toISOString(),
      });
    });
    await waitFor(
      async () => (await Promise.all([...createdUrls.values()].map(blob => blob.text())))
        .includes('replacement track audio'),
      'the refreshed song to receive a replacement source URL',
    );

    assert.equal(player.getAttribute('data-current-song'), song.id, 'the same song remains selected');
    assert.equal(player.getAttribute('src'), currentSource, 'the active audio source is unchanged');
    assert.equal(player.currentTime, 23, 'refreshing the saved audio does not reset playback position');
    assert.equal(playCalls, playCallsBeforeRefresh, 'refreshing the saved audio does not restart playback');
    assert.ok(!revokedUrls.includes(currentSource), 'the active source URL is not revoked while in use');
    assert.ok(
      rootElement.querySelector(`[data-testid="playlist-track-${song.id}"]`).textContent.includes('Playing'),
      'the song remains marked as playing after refresh',
    );

    await React.act(async () => {
      rootElement.querySelector(`[data-testid="button-play-playlist-${song.id}"]`).click();
    });
    await waitFor(
      () => player.getAttribute('src') !== currentSource && revokedUrls.includes(currentSource),
      'the replacement source to play and the old URL to be released',
    );
    assert.equal(
      await createdUrls.get(player.getAttribute('src')).text(),
      'replacement track audio',
      'the replacement audio is now active',
    );
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
    changeNotifier?.close();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    dom.window.HTMLMediaElement.prototype.play = originalPlay;
  }
});

test('reordering the playing track preserves playback and advances in the saved order', async () => {
  await contentRepository.clear();
  const tracks = ['First', 'Current', 'Last'].map((title, index) => {
    const song = newSongProject();
    song.id = `playlist-reorder-playing-${index}`;
    song.title = title;
    song.audio = new Blob([`${title} track audio`], { type: 'audio/mpeg' });
    song.audioName = `${title.toLowerCase()}.mp3`;
    song.inPlaylist = true;
    song.createdAt = `2026-02-0${index + 1}T00:00:00.000Z`;
    return song;
  });
  await contentRepository.saveSongs(tracks);

  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  const originalPlay = dom.window.HTMLMediaElement.prototype.play;
  let nextUrl = 0;
  let playCalls = 0;
  URL.createObjectURL = () => `blob:playlist-reorder-playing-${++nextUrl}`;
  URL.revokeObjectURL = () => {};
  dom.window.HTMLMediaElement.prototype.play = () => {
    playCalls++;
    return Promise.resolve();
  };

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
    const playlistIds = () => [...rootElement.querySelectorAll('.playlist-track')].map(track =>
      track.getAttribute('data-testid').replace('playlist-track-', ''),
    );
    await waitFor(() => playlistIds().join(',') === tracks.map(song => song.id).join(','), 'the initial playlist order');

    const player = rootElement.querySelector('[data-testid="playlist-audio-player"]');
    const current = tracks[1];
    await React.act(async () => {
      rootElement.querySelector(`[data-testid="button-play-playlist-${current.id}"]`).click();
    });
    await waitFor(() => rootElement.querySelector(`[data-testid="playlist-track-${current.id}"]`)?.textContent.includes('Playing'), 'the middle track to begin playing');
    const currentSource = player.getAttribute('src');
    const playCallsBeforeReorder = playCalls;

    await React.act(async () => {
      rootElement.querySelector(`[data-testid="button-playlist-earlier-${current.id}"]`).click();
    });
    await waitFor(() => playlistIds().join(',') === `${current.id},${tracks[0].id},${tracks[2].id}`, 'the playing track to move to the start');

    assert.equal(player.getAttribute('data-current-song'), current.id, 'the playing song remains selected after its queue position changes');
    assert.equal(player.getAttribute('src'), currentSource, 'reordering does not replace the playing audio source');
    assert.equal(playCalls, playCallsBeforeReorder, 'reordering does not restart playback');
    assert.ok(rootElement.querySelector(`[data-testid="playlist-track-${current.id}"]`).textContent.includes('Playing'), 'the moved song remains marked as playing');

    const saved = (await contentRepository.load()).songs;
    assert.deepEqual(
      saved.filter(song => song.inPlaylist).sort((a, b) => a.playlistOrder - b.playlistOrder).map(song => song.id),
      [current.id, tracks[0].id, tracks[2].id],
      'the reordered sequence is saved before playback advances',
    );

    await React.act(async () => player.dispatchEvent(new Event('ended')));
    await waitFor(() => player.getAttribute('data-current-song') === tracks[0].id, 'playback to advance to the track now next in the saved order');
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    dom.window.HTMLMediaElement.prototype.play = originalPlay;
  }
});

test('skipping an identical queued track keeps the merged playlist playable in order', async () => {
  await contentRepository.clear();
  const localFirst = newSongProject();
  Object.assign(localFirst, {
    id: 'playlist-overlap-local-first',
    title: 'Local first',
    audio: new Blob(['local first audio'], { type: 'audio/mpeg' }),
    audioName: 'local-first.mp3',
    inPlaylist: true,
    playlistOrder: 0,
    createdAt: '2026-01-03T00:00:00.000Z',
  });
  const localSecond = newSongProject();
  Object.assign(localSecond, {
    id: 'playlist-overlap-local-second',
    title: 'Local second',
    audio: new Blob(['local second audio'], { type: 'audio/mpeg' }),
    audioName: 'local-second.mp3',
    inPlaylist: true,
    playlistOrder: 2,
    createdAt: '2026-01-04T00:00:00.000Z',
  });
  await contentRepository.saveSongs([localFirst, localSecond]);
  const savedLocalFirstBeforeRestore = (await contentRepository.load()).songs.find(song => song.id === localFirst.id);

  const restoredFirst = newSongProject();
  Object.assign(restoredFirst, {
    id: 'playlist-overlap-restored-first',
    title: 'Restored first',
    audio: new Blob(['restored first audio'], { type: 'audio/mpeg' }),
    audioName: 'restored-first.mp3',
    inPlaylist: true,
    playlistOrder: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
  });
  const restoredSecond = newSongProject();
  Object.assign(restoredSecond, {
    id: 'playlist-overlap-restored-second',
    title: 'Restored second',
    audio: new Blob(['restored second audio'], { type: 'audio/mpeg' }),
    audioName: 'restored-second.mp3',
    inPlaylist: true,
    playlistOrder: 2,
    createdAt: '2026-01-02T00:00:00.000Z',
  });
  const archive = await createBackupArchive(
    { references: [], books: [], socials: [], preservedImports: [] },
    [restoredFirst, savedLocalFirstBeforeRestore, restoredSecond],
  );
  const preview = await readBackupArchive(archive);
  assert.deepEqual(
    await repository.importWorkspace(preview.data, preview.decodedSongs),
    { imported: 2, skipped: 1 },
    'the backup skips the identical local track and adds its new tracks',
  );

  const savedLocalFirst = (await contentRepository.load()).songs.find(song => song.id === localFirst.id);
  assert.equal(savedLocalFirst?.title, 'Local first', 'the skipped track keeps its saved title');
  assert.equal(await savedLocalFirst?.audio?.text(), 'local first audio', 'the skipped track keeps its saved audio');

  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  const originalPlay = dom.window.HTMLMediaElement.prototype.play;
  let nextUrl = 0;
  URL.createObjectURL = () => `blob:playlist-overlap-${++nextUrl}`;
  URL.revokeObjectURL = () => {};
  dom.window.HTMLMediaElement.prototype.play = () => Promise.resolve();
  const expectedIds = [
    restoredFirst.id,
    localFirst.id,
    restoredSecond.id,
    localSecond.id,
  ];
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
    const playlistIds = () => [...rootElement.querySelectorAll('.playlist-track')].map(track =>
      track.getAttribute('data-testid').replace('playlist-track-', ''),
    );
    await waitFor(
      () => playlistIds().join(',') === expectedIds.join(','),
      'the visible playlist order after restoring tracks at occupied positions',
    );
    const player = rootElement.querySelector('[data-testid="playlist-audio-player"]');
    await React.act(async () => {
      rootElement.querySelector(`[data-testid="button-play-playlist-${expectedIds[0]}"]`).click();
    });
    assert.equal(player.getAttribute('data-current-song'), expectedIds[0], 'the first merged track starts playing');
    for (const id of expectedIds.slice(1)) {
      await React.act(async () => player.dispatchEvent(new Event('ended')));
      await waitFor(
        () => player.getAttribute('data-current-song') === id,
        `continuous playback to advance to ${id}`,
      );
    }
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    dom.window.HTMLMediaElement.prototype.play = originalPlay;
  }
});

test('tracks without saved positions follow a stable order after backup restore', async () => {
  await contentRepository.clear();
  const positionedFirst = newSongProject();
  Object.assign(positionedFirst, {
    id: 'playlist-fallback-positioned-first',
    title: 'Positioned first',
    audio: new Blob(['positioned first audio'], { type: 'audio/mpeg' }),
    audioName: 'positioned-first.mp3',
    inPlaylist: true,
    playlistOrder: 0,
    createdAt: '2026-01-04T00:00:00.000Z',
  });
  const positionedSecond = newSongProject();
  Object.assign(positionedSecond, {
    id: 'playlist-fallback-positioned-second',
    title: 'Positioned second',
    audio: new Blob(['positioned second audio'], { type: 'audio/mpeg' }),
    audioName: 'positioned-second.mp3',
    inPlaylist: true,
    playlistOrder: 2,
    createdAt: '2026-01-01T00:00:00.000Z',
  });
  const missingEarlier = newSongProject();
  Object.assign(missingEarlier, {
    id: 'playlist-fallback-missing-earlier',
    title: 'Missing earlier',
    audio: new Blob(['missing earlier audio'], { type: 'audio/mpeg' }),
    audioName: 'missing-earlier.mp3',
    inPlaylist: true,
    createdAt: '2026-01-02T00:00:00.000Z',
  });
  const missingLater = newSongProject();
  Object.assign(missingLater, {
    id: 'playlist-fallback-missing-later',
    title: 'Missing later',
    audio: new Blob(['missing later audio'], { type: 'audio/mpeg' }),
    audioName: 'missing-later.mp3',
    inPlaylist: true,
    createdAt: '2026-01-03T00:00:00.000Z',
  });
  const missingSameTimeZ = newSongProject();
  Object.assign(missingSameTimeZ, {
    id: 'playlist-fallback-missing-same-time-z',
    title: 'Missing same-time Z',
    audio: new Blob(['missing same-time Z audio'], { type: 'audio/mpeg' }),
    audioName: 'missing-same-time-z.mp3',
    inPlaylist: true,
    createdAt: '2026-01-03T00:00:00.000Z',
  });
  const missingSameTimeA = newSongProject();
  Object.assign(missingSameTimeA, {
    id: 'playlist-fallback-missing-same-time-a',
    title: 'Missing same-time A',
    audio: new Blob(['missing same-time A audio'], { type: 'audio/mpeg' }),
    audioName: 'missing-same-time-a.mp3',
    inPlaylist: true,
    createdAt: '2026-01-03T00:00:00.000Z',
  });
  const expectedOrder = [
    positionedFirst.id,
    positionedSecond.id,
    missingEarlier.id,
    missingLater.id,
    missingSameTimeA.id,
    missingSameTimeZ.id,
  ];
  await contentRepository.saveSongs([
    missingSameTimeZ,
    missingLater,
    positionedSecond,
    missingEarlier,
    missingSameTimeA,
    positionedFirst,
  ]);

  const archive = await createBackupArchive(
    await repository.load(),
    (await contentRepository.load()).songs,
  );
  await repository.clear();
  const preview = await readBackupArchive(archive);
  const restoredMissingEarlier = preview.decodedSongs.find(song => song.id === missingEarlier.id);
  const restoredMissingLater = preview.decodedSongs.find(song => song.id === missingLater.id);
  assert.ok(restoredMissingEarlier && !('playlistOrder' in restoredMissingEarlier), 'the older record remains without a playlist position');
  assert.ok(restoredMissingLater && !('playlistOrder' in restoredMissingLater), 'the newer record remains without a playlist position');
  assert.ok(
    preview.decodedSongs
      .filter(song => song.id === missingSameTimeA.id || song.id === missingSameTimeZ.id)
      .every(song => !('playlistOrder' in song)),
    'records with matching creation times also remain without playlist positions',
  );
  await repository.importWorkspace(preview.data, preview.decodedSongs);

  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  const originalPlay = dom.window.HTMLMediaElement.prototype.play;
  let nextUrl = 0;
  URL.createObjectURL = () => `blob:playlist-fallback-${++nextUrl}`;
  URL.revokeObjectURL = () => {};
  dom.window.HTMLMediaElement.prototype.play = () => Promise.resolve();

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
    const playlistIds = () => [...rootElement.querySelectorAll('.playlist-track')].map(track =>
      track.getAttribute('data-testid').replace('playlist-track-', ''),
    );
    await waitFor(
      () => playlistIds().join(',') === expectedOrder.join(','),
      'the restored queue with ordered and unpositioned tracks',
    );

    const player = rootElement.querySelector('[data-testid="playlist-audio-player"]');
    for (let index = 0; index < expectedOrder.length; index++) {
      const songId = expectedOrder[index];
      if (index === 0) {
        await React.act(async () => {
          rootElement.querySelector(`[data-testid="button-play-playlist-${songId}"]`).click();
        });
      } else {
        await React.act(async () => player.dispatchEvent(new Event('ended')));
      }
      await waitFor(
        () => player.getAttribute('data-current-song') === songId,
        `playback to reach restored track ${index + 1}`,
      );
    }
  } finally {
    await React.act(async () => root.unmount());
    rootElement.replaceChildren();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    dom.window.HTMLMediaElement.prototype.play = originalPlay;
  }
});
