import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { test } from 'node:test';

globalThis.window = globalThis;

class TestBroadcastChannel extends EventTarget {
  static channels = new Set();

  constructor(name) {
    super();
    this.name = name;
    TestBroadcastChannel.channels.add(this);
  }

  postMessage(data) {
    for (const channel of TestBroadcastChannel.channels) {
      if (channel !== this && channel.name === this.name) {
        channel.dispatchEvent(new MessageEvent('message', { data }));
      }
    }
  }

  close() {
    TestBroadcastChannel.channels.delete(this);
  }
}

globalThis.BroadcastChannel = TestBroadcastChannel;
const { contentRepository, estimateBrowserStorage, estimatedRemainingBrowserStorage, getSongMediaSizes, LOCAL_STORAGE_QUOTA_ERROR_MESSAGE, MAX_BACKUP_MEDIA_BYTES, localSaveErrorMessage, mergeSongSnapshots, newSongProject } = await import('./content-repository.ts');

test('reports every stored media file and totals their byte sizes', () => {
  const song = newSongProject();
  song.audio = new Blob(['audio'], { type: 'audio/mpeg' });
  song.audioName = 'track.mp3';
  song.cover = new Blob(['cover-art'], { type: 'image/png' });
  song.coverName = 'cover.png';
  song.video = new Blob(['video-bytes'], { type: 'video/mp4' });
  song.videoName = 'track.mp4';
  song.sourceAudio = new Blob(['source'], { type: 'audio/mpeg' });
  song.sourceAudioName = 'source.mp3';
  song.mixedAudio = new Blob(['mix-result'], { type: 'audio/mpeg' });
  song.mixedAudioName = 'mix.mp3';

  const sizes = getSongMediaSizes(song);
  assert.deepEqual(sizes.files, [
    { kind: 'Audio', name: 'track.mp3', bytes: 5 },
    { kind: 'Cover image', name: 'cover.png', bytes: 9 },
    { kind: 'MP4 video', name: 'track.mp4', bytes: 11 },
    { kind: 'Source audio', name: 'source.mp3', bytes: 6 },
    { kind: 'Mixed audio', name: 'mix.mp3', bytes: 10 },
  ]);
  assert.equal(sizes.totalBytes, 41);

  assert.deepEqual(getSongMediaSizes(newSongProject()), { files: [], totalBytes: 0 });
});

test('reports browser storage estimates and keeps zero usage distinct from unavailable', async () => {
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const setNavigator = (value) => Object.defineProperty(globalThis, 'navigator', { configurable: true, value });
  try {
    setNavigator({ storage: { estimate: async () => ({ usage: 0, quota: 1024 }) } });
    assert.deepEqual(await estimateBrowserStorage(), { usage: 0, quota: 1024 });

    setNavigator({});
    assert.equal(await estimateBrowserStorage(), null);

    setNavigator({ storage: { estimate: async () => { throw new Error('Unavailable'); } } });
    assert.equal(await estimateBrowserStorage(), null);

    setNavigator({ storage: { estimate: async () => ({ usage: Number.NaN, quota: 1024 }) } });
    assert.equal(await estimateBrowserStorage(), null);
  } finally {
    if (originalNavigator) Object.defineProperty(globalThis, 'navigator', originalNavigator);
    else delete globalThis.navigator;
  }
});

test('calculates nonnegative estimated remaining browser storage', () => {
  assert.equal(estimatedRemainingBrowserStorage({ usage: 40, quota: 100 }), 60);
  assert.equal(estimatedRemainingBrowserStorage({ usage: 110, quota: 100 }), 0);
});

test('adds mixer draft storage when upgrading an existing content library', async () => {
  const legacySong = newSongProject();
  legacySong.title = 'Saved before mixer drafts';
  legacySong.audio = new Blob(['legacy source bytes'], { type: 'audio/mpeg' });
  legacySong.audioName = 'legacy-source.mp3';
  const request = indexedDB.open('aquifer-content', 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore('songs', { keyPath: 'id' });
    request.result.createObjectStore('kittEntries', { keyPath: 'id' });
  };
  const db = await new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  await new Promise((resolve, reject) => {
    const tx = db.transaction('songs', 'readwrite');
    tx.objectStore('songs').put(legacySong);
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error);
  });
  db.close();

  const draft = {
    instrumentalId: legacySong.id,
    soundbiteIds: [],
    layerStartSeconds: {},
    instrumentalVolume: 0.45,
    soundbiteVolume: 0.8,
    archiveSoundbitesAfterMix: true,
  };
  await contentRepository.saveMixerDraft(draft);
  const loaded = await contentRepository.load();
  assert.equal(await loaded.songs.find(song => song.id === legacySong.id).audio.text(), 'legacy source bytes');
  assert.deepEqual(await contentRepository.loadMixerDraft(), draft);
  await contentRepository.clear();
});

test('persists mixer placements and preferences without rewriting source tracks', async () => {
  await contentRepository.clear();
  const instrumental = newSongProject();
  instrumental.audio = new Blob(['original instrumental'], { type: 'audio/mpeg' });
  instrumental.audioName = 'instrumental.mp3';
  const soundbite = newSongProject();
  soundbite.audio = new Blob(['original soundbite'], { type: 'audio/mpeg' });
  soundbite.audioName = 'soundbite.mp3';
  await contentRepository.saveSongs([instrumental, soundbite]);
  const draft = {
    instrumentalId: instrumental.id,
    soundbiteIds: [soundbite.id],
    layerStartSeconds: { [soundbite.id]: 27 },
    soundbiteTrimStartSeconds: { [soundbite.id]: 4.5 },
    soundbiteTrimEndSeconds: { [soundbite.id]: 18 },
    instrumentalVolume: 0.35,
    soundbiteVolume: 0.65,
    archiveSoundbitesAfterMix: false,
  };

  await contentRepository.saveMixerDraft(draft);
  assert.deepEqual(await contentRepository.loadMixerDraft(), draft);

  const savedSources = (await contentRepository.load()).songs;
  assert.equal(await savedSources.find(song => song.id === instrumental.id).audio.text(), 'original instrumental');
  assert.equal(await savedSources.find(song => song.id === soundbite.id).audio.text(), 'original soundbite');
  assert.equal(savedSources.find(song => song.id === soundbite.id).archived, false);

  await contentRepository.clear();
  assert.equal(await contentRepository.loadMixerDraft(), null, 'clearing the local library also clears its mixer draft');
});

test('explains how to recover from direct and wrapped local storage quota errors', () => {
  const quotaError = new DOMException('Storage is full', 'QuotaExceededError');
  assert.equal(localSaveErrorMessage(quotaError, 'fallback'), LOCAL_STORAGE_QUOTA_ERROR_MESSAGE);
  assert.equal(localSaveErrorMessage(new Error('Video save failed', { cause: quotaError }), 'fallback'), LOCAL_STORAGE_QUOTA_ERROR_MESSAGE);
});

test('preserves clear messages for non-quota local storage errors', () => {
  const storageError = new DOMException('The transaction was aborted', 'AbortError');
  assert.equal(localSaveErrorMessage(storageError, 'fallback'), 'The transaction was aborted');
  assert.equal(localSaveErrorMessage(null, 'Could not save this item.'), 'Could not save this item.');
});

function videoFile(name, type, size = 12) {
  const file = new Blob(['fake mp4 bytes'], { type });
  Object.defineProperty(file, 'name', { value: name });
  if (size > 12) Object.defineProperty(file, 'size', { value: size });
  return file;
}

test('persists a valid published Suno MP4 in the local content library after reload', async () => {
  const song = newSongProject();
  song.title = 'Workout test';
  song.audio = new Blob(['fake mp3 bytes'], { type: 'audio/mpeg' });
  song.audioName = 'workout.mp3';
  song.cover = new Blob(['fake cover bytes'], { type: 'image/png' });
  song.coverName = 'cover.png';
  song.video = new Blob(['fake mp4 bytes'], { type: 'video/mp4' });
  song.videoName = 'suno-video.mp4';
  song.sourceAudio = new Blob(['source mp3 bytes'], { type: 'audio/mpeg' });
  song.sourceAudioName = 'video-audio.mp3';
  song.mixedAudio = new Blob(['mixed mp3 bytes'], { type: 'audio/mpeg' });
  song.mixedAudioName = 'workout-mix.mp3';
  song.inPlaylist = true;
  song.published = true;
  await contentRepository.saveSong(song);
  const video = videoFile('suno-video.mp4', 'video/mp4');
  await contentRepository.saveSunoVideo(song, video);
  const loaded = await contentRepository.load();
  const restored = loaded.songs.find(item => item.id === song.id);
  assert.equal(restored?.title, song.title);
  assert.equal(restored?.audio?.type, 'audio/mpeg');
  assert.equal(await restored?.audio?.text(), 'fake mp3 bytes');
  assert.equal(await restored?.cover?.text(), 'fake cover bytes');
  assert.equal(restored?.video?.type, 'video/mp4');
  assert.equal(await restored?.video?.text(), 'fake mp4 bytes');
  assert.equal(await restored?.sourceAudio?.text(), 'source mp3 bytes');
  assert.equal(await restored?.mixedAudio?.text(), 'mixed mp3 bytes');
  assert.equal(restored?.videoName, 'suno-video.mp4');
  assert.equal(restored?.inPlaylist, true);
  assert.equal(restored?.published, true);
  await contentRepository.clear();
});

test('rejects non-MP4 and 20 MB-or-larger uploads without replacing the saved video', async () => {
  const song = newSongProject();
  song.video = new Blob(['original video'], { type: 'video/mp4' });
  song.videoName = 'original.mp4';
  await contentRepository.saveSong(song);

  const invalidFiles = [
    videoFile('new-video.webm', 'video/webm'),
    videoFile('renamed.mp4', 'video/webm'),
    videoFile('exactly-20mb.mp4', 'video/mp4', 20_000_000),
    videoFile('over-20mb.mp4', 'video/mp4', 20_000_001),
  ];
  for (const file of invalidFiles) {
    await assert.rejects(contentRepository.saveSunoVideo(song, file), /MP4|20 MB/);
    const loaded = await contentRepository.load();
    const saved = loaded.songs.find(item => item.id === song.id);
    assert.equal(saved?.videoName, 'original.mp4');
    assert.equal(await saved?.video?.text(), 'original video');
  }
  await contentRepository.clear();
});

test('keeps the saved video when the IndexedDB upload transaction aborts', async () => {
  const song = newSongProject();
  song.video = new Blob(['original video'], { type: 'video/mp4' });
  song.videoName = 'original.mp4';
  await contentRepository.saveSong(song);

  const replacement = videoFile('replacement.mp4', 'video/mp4');
  const originalPut = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (...args) {
    const request = originalPut.apply(this, args);
    request.addEventListener('success', () => this.transaction.abort(), { once: true });
    return request;
  };
  try {
    await assert.rejects(
      contentRepository.saveSunoVideo(song, replacement),
      /Could not save this MP4.*previously saved video is unchanged/,
    );
  } finally {
    IDBObjectStore.prototype.put = originalPut;
  }

  const saved = (await contentRepository.load()).songs.find(item => item.id === song.id);
  assert.equal(saved?.videoName, 'original.mp4');
  assert.equal(await saved?.video?.text(), 'original video');

  await contentRepository.saveSunoVideo(song, replacement);
  const retried = (await contentRepository.load()).songs.find(item => item.id === song.id);
  assert.equal(retried?.videoName, 'replacement.mp4');
  assert.equal(await retried?.video?.text(), 'fake mp4 bytes');
  await contentRepository.clear();
});

test('keeps the saved MP3 when its transaction aborts and saves the same file on retry', async () => {
  const song = newSongProject();
  song.audio = new Blob(['original audio'], { type: 'audio/mpeg' });
  song.audioName = 'original.mp3';
  await contentRepository.saveSong(song);

  const replacement = new Blob(['replacement audio'], { type: 'audio/mpeg' });
  const retrySong = { ...song, audio: replacement, audioName: 'replacement.mp3' };
  const originalPut = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (...args) {
    const request = originalPut.apply(this, args);
    request.addEventListener('success', () => this.transaction.abort(), { once: true });
    return request;
  };
  try {
    await assert.rejects(contentRepository.saveSong(retrySong));
  } finally {
    IDBObjectStore.prototype.put = originalPut;
  }

  const unchanged = (await contentRepository.load()).songs.find(item => item.id === song.id);
  assert.equal(unchanged?.audioName, 'original.mp3');
  assert.equal(await unchanged?.audio?.text(), 'original audio');

  await contentRepository.saveSong(retrySong);
  const retried = (await contentRepository.load()).songs.find(item => item.id === song.id);
  assert.equal(retried?.audioName, 'replacement.mp3');
  assert.equal(await retried?.audio?.text(), 'replacement audio');
  await contentRepository.clear();
});

test('keeps an existing song unchanged when a quota error rejects a save', async () => {
  const song = newSongProject();
  song.title = 'Existing track';
  song.audio = new Blob(['original audio'], { type: 'audio/mpeg' });
  song.audioName = 'original.mp3';
  await contentRepository.saveSong(song);

  const replacement = { ...song, audio: new Blob(['replacement audio'], { type: 'audio/mpeg' }), audioName: 'replacement.mp3' };
  const quotaError = new DOMException('Simulated song storage quota failure', 'QuotaExceededError');
  const originalPut = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (...args) {
    if (this.name === 'songs') throw quotaError;
    return originalPut.apply(this, args);
  };
  try {
    await assert.rejects(contentRepository.saveSong(replacement), error => error === quotaError);
  } finally {
    IDBObjectStore.prototype.put = originalPut;
  }

  const saved = (await contentRepository.load()).songs.find(item => item.id === song.id);
  assert.equal(saved?.audioName, 'original.mp3');
  assert.equal(await saved?.audio?.text(), 'original audio');
  await contentRepository.clear();
});

test('preserves a quota error when a song restore write is rejected', async () => {
  const song = newSongProject();
  song.id = 'quota-limited-song';
  song.audio = new Blob(['new audio'], { type: 'audio/mpeg' });
  song.audioName = 'new.mp3';
  const quotaError = new DOMException('Simulated song storage quota failure', 'QuotaExceededError');
  const originalAdd = IDBObjectStore.prototype.add;
  IDBObjectStore.prototype.add = function (...args) {
    if (this.name === 'songs') throw quotaError;
    return originalAdd.apply(this, args);
  };

  try {
    await assert.rejects(contentRepository.importSongs([song]), error => error === quotaError);
  } finally {
    IDBObjectStore.prototype.add = originalAdd;
  }

  assert.deepEqual((await contentRepository.load()).songs, []);
});

test('removes only a song video and keeps a published song with its MP3', async () => {
  const song = newSongProject();
  song.title = 'Keep this song';
  song.lyrics = 'Keep these lyrics';
  song.audio = new Blob(['mp3 bytes'], { type: 'audio/mpeg' });
  song.audioName = 'song.mp3';
  song.cover = new Blob(['cover bytes'], { type: 'image/png' });
  song.coverName = 'cover.png';
  song.video = new Blob(['mp4 bytes'], { type: 'video/mp4' });
  song.videoName = 'mistaken.mp4';
  song.inPlaylist = true;
  song.published = true;
  await contentRepository.saveSong(song);

  const updated = await contentRepository.removeVideo(song);
  const restored = contentRepository.load().then(content => content.songs.find(item => item.id === song.id));
  const saved = await restored;

  assert.equal(updated.video, null);
  assert.equal(updated.videoName, '');
  assert.equal(updated.published, true);
  assert.equal(saved?.video, null);
  assert.equal(saved?.videoName, '');
  assert.equal(saved?.title, song.title);
  assert.equal(saved?.lyrics, song.lyrics);
  assert.equal(await saved?.audio?.text(), 'mp3 bytes');
  assert.equal(await saved?.cover?.text(), 'cover bytes');
  assert.equal(saved?.inPlaylist, true);
  assert.equal(saved?.published, true);
  await contentRepository.clear();
});

test('unpublishes a video-only song when its video is removed', async () => {
  const song = newSongProject();
  song.video = new Blob(['mp4 bytes'], { type: 'video/mp4' });
  song.videoName = 'suno.mp4';
  song.published = true;
  await contentRepository.saveSong(song);

  const updated = await contentRepository.removeVideo(song);

  assert.equal(updated.video, null);
  assert.equal(updated.videoName, '');
  assert.equal(updated.published, false);
  await contentRepository.clear();
});

test('keeps extracted source audio published when its video is removed', async () => {
  const song = newSongProject();
  song.video = new Blob(['mp4 bytes'], { type: 'video/mp4' });
  song.videoName = 'source.mp4';
  song.sourceAudio = new Blob(['extracted audio'], { type: 'audio/mpeg' });
  song.sourceAudioName = 'source-audio.mp3';
  song.published = true;
  await contentRepository.saveSong(song);

  const updated = await contentRepository.removeVideo(song);

  assert.equal(updated.video, null);
  assert.equal(updated.sourceAudio?.size, 'extracted audio'.length);
  assert.equal(updated.published, true);
  await contentRepository.clear();
});

test('removes saved audio while retaining track details and clearing unusable playback placements', async () => {
  const song = newSongProject();
  song.title = 'Track with removable audio';
  song.lyrics = 'Keep these words';
  song.album = 'Keep this album';
  song.audio = new Blob(['original audio'], { type: 'audio/mpeg' });
  song.audioName = 'original.mp3';
  song.mixedAudio = new Blob(['mixed audio'], { type: 'audio/mpeg' });
  song.mixedAudioName = 'mixed.mp3';
  song.sourceAudio = new Blob(['source audio'], { type: 'audio/mpeg' });
  song.sourceAudioName = 'source.mp3';
  song.inPlaylist = true;
  song.published = true;
  await contentRepository.saveSong(song);

  const updated = await contentRepository.removeAudio(song);
  const saved = (await contentRepository.load()).songs.find(item => item.id === song.id);

  for (const slot of ['audio', 'mixedAudio', 'sourceAudio']) {
    assert.equal(updated[slot], null);
    assert.equal(updated[`${slot}Name`], '');
    assert.equal(saved?.[slot], null);
    assert.equal(saved?.[`${slot}Name`], '');
  }
  assert.equal(saved?.title, song.title);
  assert.equal(saved?.lyrics, song.lyrics);
  assert.equal(saved?.album, song.album);
  assert.equal(saved?.inPlaylist, false);
  assert.equal(saved?.published, false);
  await contentRepository.clear();
});

test('removing audio keeps a published video and removing a cover preserves all other media', async () => {
  const song = newSongProject();
  song.title = 'Track with remaining video';
  song.audio = new Blob(['audio'], { type: 'audio/mpeg' });
  song.audioName = 'song.mp3';
  song.cover = new Blob(['cover'], { type: 'image/png' });
  song.coverName = 'cover.png';
  song.video = new Blob(['video'], { type: 'video/mp4' });
  song.videoName = 'song.mp4';
  song.published = true;
  await contentRepository.saveSong(song);

  const withoutAudio = await contentRepository.removeAudio(song);
  assert.equal(withoutAudio.published, true);
  assert.equal(withoutAudio.videoName, 'song.mp4');
  const withoutCover = await contentRepository.removeCover(withoutAudio);
  const saved = (await contentRepository.load()).songs.find(item => item.id === song.id);

  assert.equal(withoutCover.cover, null);
  assert.equal(withoutCover.coverName, '');
  assert.equal(saved?.title, song.title);
  assert.equal(saved?.lyrics, song.lyrics);
  assert.equal(saved?.videoName, song.videoName);
  assert.equal(saved?.published, true);
  assert.equal(saved?.cover, null);
  await contentRepository.clear();
});

test('notifies another tab when a published video is removed and preserves newer local edits', async () => {
  const song = newSongProject();
  song.title = 'Published video';
  song.video = new Blob(['mp4 bytes'], { type: 'video/mp4' });
  song.videoName = 'published.mp4';
  song.published = true;
  await contentRepository.saveSong(song);

  const localEdit = { ...song, title: 'Newer local title', updatedAt: new Date(Date.now() + 60_000).toISOString() };
  const peer = new TestBroadcastChannel('aquifer-content-song-changes');
  const peerRefresh = new Promise((resolve, reject) => {
    peer.addEventListener('message', async event => {
      try {
        const refreshed = await contentRepository.load();
        resolve({ change: event.data, songs: mergeSongSnapshots([localEdit], refreshed.songs, event.data) });
      } catch (error) {
        reject(error);
      }
    }, { once: true });
  });

  await contentRepository.removeVideo(song);
  const { change, songs } = await peerRefresh;
  const refreshedSong = songs.find(item => item.id === song.id);

  assert.equal(change.type, 'songs-changed');
  assert.equal(refreshedSong?.title, 'Newer local title');
  assert.equal(refreshedSong?.videoName, 'published.mp4');
  assert.equal(refreshedSong?.published, true);

  const withoutNewerLocalEdit = mergeSongSnapshots([song], await contentRepository.load().then(content => content.songs), change);
  const removedVideoSong = withoutNewerLocalEdit.find(item => item.id === song.id);
  assert.equal(removedVideoSong?.video, null);
  assert.equal(removedVideoSong?.published, false);
  assert.equal(withoutNewerLocalEdit.filter(item => item.published).length, 0);
  peer.close();
  await contentRepository.clear();
});

test('saves a layered mix and archives its soundbites atomically', async () => {
  await contentRepository.clear();
  const instrumental = newSongProject();
  instrumental.id = 'layer-instrumental';
  instrumental.title = 'Instrumental bed';
  instrumental.audio = new Blob(['instrumental'], { type: 'audio/mpeg' });
  instrumental.audioName = 'instrumental.mp3';
  const soundbite = newSongProject();
  soundbite.id = 'layer-soundbite';
  soundbite.title = 'Soundbite one';
  soundbite.audio = new Blob(['soundbite'], { type: 'audio/mpeg' });
  soundbite.audioName = 'soundbite.mp3';
  await contentRepository.saveSongs([instrumental, soundbite]);

  const output = newSongProject();
  output.id = 'layered-output';
  output.title = 'Instrumental bed + 1 soundbites';
  output.audio = new Blob(['mixed output'], { type: 'audio/mpeg' });
  output.audioName = 'layered-output.mp3';
  output.mixLayerBaseId = instrumental.id;
  output.mixLayerBaseTitle = instrumental.title;
  output.mixLayerSourceIds = [soundbite.id];
  output.mixLayerSourceTitles = [soundbite.title];
  output.mixInstrumentalVolume = 0.45;
  output.mixSoundbiteVolume = 0.8;

  const originalPut = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (...args) {
    const request = originalPut.apply(this, args);
    if (this.name === 'songs' && args[0]?.id === soundbite.id) {
      request.addEventListener('success', () => this.transaction.abort(), { once: true });
    }
    return request;
  };
  try {
    await assert.rejects(contentRepository.saveSongs([output, { ...soundbite, archived: true }]));
  } finally {
    IDBObjectStore.prototype.put = originalPut;
  }
  let saved = (await contentRepository.load()).songs;
  assert.equal(saved.some(song => song.id === output.id), false);
  assert.equal(saved.find(song => song.id === soundbite.id)?.archived, false);

  await contentRepository.saveSongs([output, { ...soundbite, archived: true }]);
  saved = (await contentRepository.load()).songs;
  const savedMix = saved.find(song => song.id === output.id);
  assert.equal(saved.find(song => song.id === soundbite.id)?.archived, true);
  assert.equal(savedMix?.mixLayerBaseId, instrumental.id);
  assert.deepEqual(savedMix?.mixLayerSourceIds, [soundbite.id]);
  assert.deepEqual(savedMix?.mixLayerSourceTitles, [soundbite.title]);
  await contentRepository.clear();
});

test('reloaded layered mixes retain multiple named sources and archived originals', async () => {
  await contentRepository.clear();
  const instrumental = newSongProject();
  instrumental.id = 'reload-instrumental';
  instrumental.title = 'Rain on the Headwaters';
  instrumental.audio = new Blob(['instrumental mp3'], { type: 'audio/mpeg' });
  instrumental.audioName = 'rain-on-the-headwaters.mp3';
  const firstBite = newSongProject();
  firstBite.id = 'reload-bite-one';
  firstBite.title = 'A River Remembers';
  firstBite.audio = new Blob(['first soundbite mp3'], { type: 'audio/mpeg' });
  firstBite.audioName = 'river-remembers.mp3';
  firstBite.archived = true;
  const secondBite = newSongProject();
  secondBite.id = 'reload-bite-two';
  secondBite.title = 'The Water Returns';
  secondBite.audio = new Blob(['second soundbite mp3'], { type: 'audio/mpeg' });
  secondBite.audioName = 'water-returns.mp3';
  secondBite.archived = true;
  const mix = newSongProject();
  mix.id = 'reload-layered-mix';
  mix.title = 'Rain on the Headwaters + 2 soundbites';
  mix.audio = new Blob(['rendered mix mp3'], { type: 'audio/mpeg' });
  mix.audioName = 'rain-on-the-headwaters-layered.mp3';
  mix.mixLayerBaseId = instrumental.id;
  mix.mixLayerBaseTitle = instrumental.title;
  mix.mixLayerSourceIds = [firstBite.id, secondBite.id];
  mix.mixLayerSourceTitles = [firstBite.title, secondBite.title];
  mix.mixLayerStartSeconds = [0, 12];

  await contentRepository.saveSongs([instrumental, firstBite, secondBite, mix]);
  const reloaded = (await contentRepository.load()).songs;
  const savedMix = reloaded.find(song => song.id === mix.id);
  assert.equal(savedMix?.audio.type, 'audio/mpeg');
  assert.equal(await savedMix?.audio.text(), 'rendered mix mp3');
  assert.equal(savedMix?.mixLayerBaseId, instrumental.id);
  assert.equal(savedMix?.mixLayerBaseTitle, instrumental.title);
  assert.deepEqual(savedMix?.mixLayerSourceIds, [firstBite.id, secondBite.id]);
  assert.deepEqual(savedMix?.mixLayerSourceTitles, [firstBite.title, secondBite.title]);
  assert.deepEqual(savedMix?.mixLayerStartSeconds, [0, 12]);
  for (const source of [firstBite, secondBite]) {
    const archived = reloaded.find(song => song.id === source.id);
    assert.equal(archived?.archived, true);
    assert.equal(archived?.title, source.title);
    assert.equal(await archived?.audio.text(), await source.audio.text());
  }
  assert.equal(reloaded.find(song => song.id === instrumental.id)?.archived, false);
  await contentRepository.clear();
});

test('refuses to export when combined song media exceeds the documented backup limit', async () => {
  const originalLoad = contentRepository.load;
  const oversized = newSongProject();
  const audio = new Blob(['x'], { type: 'audio/mpeg' });
  Object.defineProperty(audio, 'size', { value: MAX_BACKUP_MEDIA_BYTES + 1 });
  oversized.audio = audio;
  oversized.audioName = 'large.mp3';
  contentRepository.load = async () => ({ songs: [oversized], kittEntries: [] });
  try {
    await assert.rejects(contentRepository.exportSongs(), /50 MiB backup limit/);
  } finally {
    contentRepository.load = originalLoad;
  }
});
