import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { test } from 'node:test';

globalThis.window = globalThis;
const validation = await import('./import-validation.ts');
const { repository } = await import('./repository.ts');
const { contentRepository, newSongProject, restoreBackupSong } = await import('./content-repository.ts');

const now = '2026-11-06T12:00:00.000Z';
const reference = (id, title = 'Source') => ({
  id, title, content: 'Source text', tags: [], sourceFilename: 'source.md',
  createdAt: now, updatedAt: now, material: { kind: 'source', sourceIds: [] },
});
const { createBackup } = await import('./repository.ts');
const backup = (references = [reference('ref-1')]) => JSON.stringify({
  application: 'Aquifer', formatVersion: 1, exportedAt: now,
  references, books: [], socials: [], preservedImports: [],
});

function songSnapshot(song) {
  const { audio, cover, video, sourceAudio, mixedAudio, ...details } = song;
  return {
    details,
    media: Object.fromEntries(
      Object.entries({ audio, cover, video, sourceAudio, mixedAudio }).map(([slot, file]) => [
        slot,
        file ? { type: file.type, name: song[`${slot}Name`], text: null } : null,
      ]),
    ),
  };
}

function backupSong(id, title, audioText) {
  const song = newSongProject();
  song.id = id;
  song.title = title;
  song.audioName = `${id}.mp3`;
  return {
    ...song,
    audio: {
      name: song.audioName,
      type: 'audio/mpeg',
      data: Buffer.from(audioText).toString('base64'),
    },
    cover: null,
    video: null,
    sourceAudio: null,
    mixedAudio: null,
  };
}

async function workspaceSnapshot() {
  const [workspace, content] = await Promise.all([repository.load(), contentRepository.load()]);
  const songs = await Promise.all(content.songs.map(async song => {
    const snapshot = songSnapshot(song);
    for (const [slot, file] of Object.entries({
      audio: song.audio,
      cover: song.cover,
      video: song.video,
      sourceAudio: song.sourceAudio,
      mixedAudio: song.mixedAudio,
    })) {
      if (file) snapshot.media[slot].text = await file.text();
    }
    return snapshot;
  }));
  return { ...workspace, songs };
}

test('accepts valid backups and rejects malformed, unsupported, oversized, and over-count payloads', () => {
  assert.equal(validation.validateBackup(backup()).references.length, 1);
  assert.throws(() => validation.validateBackup('{bad json'), /valid JSON/);
  assert.throws(() => validation.validateBackup(JSON.stringify({ application: 'Aquifer', formatVersion: 9 })), /version/);
  assert.throws(() => validation.validateBackupSize(validation.IMPORT_LIMITS.backupBytes + 1), /75 MiB/);
  assert.throws(() => validation.validateBackup(backup([{ ...reference('bad'), title: 42 }])), /must be text/);
  assert.throws(() => validation.validateBackup(backup([{ ...reference('bad-accepted'), material: { kind: 'accepted', sourceIds: [], review: {} } }])), /needs a source link/);
  assert.doesNotThrow(() => validation.validateBackup(backup([{
    ...reference('accepted'), material: { kind: 'accepted', sourceIds: ['reference:ref-1'], review: { reviewer: 'Author', reviewedAt: now } },
  }])));
  assert.doesNotThrow(() => validation.validateBackup(backup([{
    ...reference('accepted-with-note'), material: { kind: 'accepted', sourceIds: ['reference:ref-1'], review: { reviewer: 'Author', reviewedAt: now, note: 'Reasoned from the linked text.' } },
  }])));
  assert.doesNotThrow(() => validation.validateBackup(backup([{
    ...reference('accepted-with-snapshot'),
    material: { kind: 'accepted', sourceIds: ['reference:ref-1'], review: { reviewer: 'Author', reviewedAt: now }, acceptedText: 'Text accepted at review time.' },
    reviewHistory: [{ reviewer: 'Earlier author', reviewedAt: now, acceptedText: 'Earlier accepted wording.' }],
  }])));
  assert.throws(() => validation.validateBackup(backup([{
    ...reference('invalid-snapshot'), material: { kind: 'accepted', sourceIds: ['reference:ref-1'], review: { reviewer: 'Author', reviewedAt: now }, acceptedText: 23 },
  }])), /accepted text snapshot must be text/);
  assert.throws(() => validation.validateBackup(backup([{
    ...reference('too-long-note'), material: { kind: 'accepted', sourceIds: ['reference:ref-1'], review: { reviewer: 'Author', reviewedAt: now, note: 'n'.repeat(2001) } },
  }])), /review note is longer than the 2,000 character limit/);
  assert.doesNotThrow(() => validation.validateBackup(backup([{
    ...reference('with-history'),
    reviewHistory: [{ reviewer: 'First reviewer', reviewedAt: '2026-10-01T12:00:00.000Z' }],
    material: { kind: 'source', sourceIds: [] },
  }])));
  assert.throws(() => validation.validateBackup(backup([{
    ...reference('bad-history'), reviewHistory: [{ reviewer: '', reviewedAt: now }],
  }])), /reviewer cannot be empty/);
  const many = Array.from({ length: validation.IMPORT_LIMITS.backupRecords + 1 }, (_, i) => reference(`id-${i}`));
  assert.throws(() => validation.validateBackup(backup(many)), /no more than/);
  assert.throws(() => validation.validateBackup(backup([reference('same'), reference('same')])), /duplicate ID/);
});

test('backs up mixer drafts, validates their limits, and leaves drafts intact for older backups', async () => {
  await repository.clear();
  const draft = {
    instrumentalId: 'mix-instrumental',
    soundbiteIds: ['mix-bite'],
    layerStartSeconds: { 'mix-bite': 24 },
    soundbiteTrimStartSeconds: { 'mix-bite': 3.25 },
    soundbiteTrimEndSeconds: { 'mix-bite': 18 },
    soundbiteVolumes: { 'mix-bite': 0.35 },
    instrumentalVolume: 0.4,
    soundbiteVolume: 0.7,
    archiveSoundbitesAfterMix: false,
  };
  const input = createBackup({ references: [], books: [], socials: [], preservedImports: [] }, [], draft);
  const validated = validation.validateBackup(JSON.stringify(input));
  assert.deepEqual(validated.mixerDraft, draft);
  await repository.importWorkspace(validated);
  assert.deepEqual(await contentRepository.loadMixerDraft(), draft);

  const oldBackup = validation.validateBackup(backup([]));
  await repository.importWorkspace(oldBackup);
  assert.deepEqual(await contentRepository.loadMixerDraft(), draft, 'a backup without a draft does not erase the current draft');

  assert.throws(() => validation.validateBackup(JSON.stringify({
    ...input,
    mixerDraft: { ...draft, soundbiteIds: Array.from({ length: 13 }, (_, index) => `bite-${index}`) },
  })), /no more than 12/);
  assert.throws(() => validation.validateBackup(JSON.stringify({
    ...input,
    mixerDraft: { ...draft, soundbiteVolume: 1.1 },
  })), /between 0 and 1/);
  assert.throws(() => validation.validateBackup(JSON.stringify({
    ...input,
    mixerDraft: { ...draft, soundbiteVolumes: { 'unknown-bite': 0.5 } },
  })), /must match selected soundbites/);
  assert.throws(() => validation.validateBackup(JSON.stringify({
    ...input,
    mixerDraft: { ...draft, soundbiteTrimEndSeconds: { 'mix-bite': 2 } },
  })), /later than their trim-in/);
  assert.throws(() => validation.validateBackup(JSON.stringify({
    ...input,
    mixerDraft: { ...draft, soundbiteTrimStartSeconds: { 'unknown-bite': 1 } },
  })), /must match selected soundbites/);
  await repository.clear();
});

test('backup previews list song titles, all media filenames, and decoded sizes', () => {
  const song = {
    id: 'preview-song', title: 'Preview track', lyrics: '', createdAt: now, updatedAt: now,
    audioName: 'lead.mp3', coverName: 'art.png', videoName: 'video.mp4',
    sourceAudioName: 'source.mp3', mixedAudioName: 'mix.mp3',
    audio: { name: 'lead.mp3', type: 'audio/mpeg', data: Buffer.from('audio').toString('base64') },
    cover: { name: 'art.png', type: 'image/png', data: Buffer.from('cover').toString('base64') },
    video: { name: 'video.mp4', type: 'video/mp4', data: Buffer.from('video').toString('base64') },
    sourceAudio: { name: 'source.mp3', type: 'audio/mpeg', data: Buffer.from('source').toString('base64') },
    mixedAudio: { name: 'mix.mp3', type: 'audio/mpeg', data: Buffer.from('mixed').toString('base64') },
    inPlaylist: false, published: false,
  };
  const raw = JSON.stringify({
    application: 'Aquifer', formatVersion: 2, exportedAt: now,
    references: [], books: [], socials: [], preservedImports: [], songs: [song],
  });
  const data = validation.validateBackup(raw);
  const preview = validation.buildBackupPreview(data, new TextEncoder().encode(raw).byteLength);
  assert.equal(preview.backupBytes, new TextEncoder().encode(raw).byteLength);
  assert.equal(preview.mediaBytes, 26);
  assert.equal(preview.songs[0].title, 'Preview track');
  assert.deepEqual(preview.songs[0].mediaFiles.map(file => file.filename), ['lead.mp3', 'art.png', 'video.mp4', 'source.mp3', 'mix.mp3']);
  assert.deepEqual(preview.songs[0].mediaFiles.map(file => file.bytes), [5, 5, 5, 6, 5]);
});

test('backup previews count content records, accepted decisions, and prior review history', () => {
  const accepted = { kind: 'accepted', sourceIds: ['reference:ref-1'], review: { reviewer: 'Author', reviewedAt: now } };
  const withHistory = [{ reviewer: 'Earlier reviewer', reviewedAt: now }, { reviewer: 'Another reviewer', reviewedAt: now }];
  const data = {
    references: [
      { ...reference('accepted-reference'), material: accepted },
      { ...reference('historic-reference'), reviewHistory: withHistory },
    ],
    books: [{
      id: 'accepted-book', title: 'Reviewed book', createdAt: now, updatedAt: now,
      material: accepted, reviewHistory: [{ reviewer: 'Editor', reviewedAt: now }],
    }],
    socials: [
      { id: 'historic-social', createdAt: now, updatedAt: now, reviewHistory: [{ reviewer: 'Editor', reviewedAt: now }] },
      { id: 'plain-social', createdAt: now, updatedAt: now },
    ],
    preservedImports: [],
  };
  const preview = validation.buildBackupPreview(data, 123);
  assert.equal(preview.referenceCount, 2);
  assert.equal(preview.bookCount, 1);
  assert.equal(preview.socialDraftCount, 2);
  assert.equal(preview.acceptedDecisionCount, 2);
  assert.equal(preview.priorReviewHistoryCount, 3);
});

test('enforces text file count, extension, per-file and aggregate byte limits', () => {
  assert.throws(() => validation.validateTextBatch([{ name: 'too-big.md', size: validation.IMPORT_LIMITS.textFileBytes + 1 }]), /5 MiB/);
  assert.throws(() => validation.validateTextBatch([{ name: 'bad.pdf', size: 1 }]), /\.md or \.txt/);
  assert.throws(() => validation.validateTextBatch(Array.from({ length: 21 }, (_, i) => ({ name: `${i}.md`, size: 1 }))), /no more than/);
  assert.throws(() => validation.validateTextContent('é'.repeat(validation.IMPORT_LIMITS.textFileBytes), 'unicode.md'), /5 MiB/);
});

test('skips identical IDs and rejects conflicting IDs without a partial plan', () => {
  const existing = { references: [reference('same')], books: [], socials: [], preservedImports: [] };
  const same = { references: [reference('same')], books: [], socials: [], preservedImports: [] };
  assert.equal(validation.planWorkspaceImport(same, existing).skipped, 1);
  assert.throws(
    () => validation.planWorkspaceImport({ references: [reference('same', 'Changed')] }, existing),
    /Reference “same” conflicts with an existing record/,
  );
});

test('IndexedDB restore skips identical records and leaves data untouched on ID conflicts', async () => {
  await repository.clear();
  const existing = reference('stable');
  await repository.saveReference(existing);
  const reordered = Object.fromEntries(Object.entries(existing).reverse());
  assert.deepEqual(await repository.importWorkspace({ references: [reordered] }), { imported: 0, skipped: 1 });
  await assert.rejects(
    repository.importWorkspace({ references: [reference('new-before-conflict'), reference('stable', 'Changed')] }),
    /conflicts with an existing record/,
  );
  const after = await repository.load();
  assert.deepEqual(after.references, [existing]);
});

test('cross-type backup ID conflicts roll back new text and media records', async () => {
  await repository.clear();
  const existingBook = {
    id: 'cross-type-existing-book', title: 'Existing book', description: 'Saved description',
    content: 'Saved book text', status: 'ready', createdAt: now, updatedAt: now,
  };
  const existingSong = newSongProject();
  existingSong.id = 'cross-type-existing-song';
  existingSong.audio = new Blob(['saved song audio'], { type: 'audio/mpeg' });
  existingSong.audioName = 'saved-song.mp3';
  await Promise.all([
    repository.saveBook(existingBook),
    contentRepository.saveSong(existingSong),
  ]);
  const before = await workspaceSnapshot();
  const incomingSong = backupSong('cross-type-new-song', 'New song', 'new song audio');
  const payload = createBackup({
    references: [
      reference('cross-type-new-reference'),
      reference(existingBook.id, 'Conflicting reference'),
    ],
    books: [],
    socials: [{
      id: 'cross-type-new-social', title: 'New social', platform: 'Instagram',
      content: 'New social text', status: 'draft', sourceId: null, createdAt: now, updatedAt: now,
    }],
    preservedImports: [{
      id: 'cross-type-new-import', filename: 'new.md', raw: 'new import',
      reason: 'New import', createdAt: now,
    }],
  }, [incomingSong]);
  const validated = validation.validateBackup(JSON.stringify(payload));

  await assert.rejects(
    repository.importWorkspace(validated),
    /conflicts with an existing record/,
  );

  assert.deepEqual(await workspaceSnapshot(), before);
});

test('mixed backup restore reports only new records as imported and preserves the combined workspace', async () => {
  await repository.clear();
  const existingReference = reference('mixed-existing-reference');
  const newReference = reference('mixed-new-reference');
  const existingBook = {
    id: 'mixed-existing-book', title: 'Existing book', description: 'Saved description',
    content: 'Saved book text', status: 'ready', createdAt: now, updatedAt: now,
  };
  const newBook = {
    id: 'mixed-new-book', title: 'New book', description: 'New description',
    content: 'New book text', status: 'draft', createdAt: now, updatedAt: now,
  };
  const existingSocial = {
    id: 'mixed-existing-social', title: 'Existing social', platform: 'Instagram',
    content: 'Saved social text', status: 'ready', sourceId: null, createdAt: now, updatedAt: now,
  };
  const newSocial = {
    id: 'mixed-new-social', title: 'New social', platform: 'Instagram',
    content: 'New social text', status: 'draft', sourceId: null, createdAt: now, updatedAt: now,
  };
  const existingImport = {
    id: 'mixed-existing-import', filename: 'existing.md', raw: 'saved import',
    reason: 'Existing import', createdAt: now,
  };
  const newImport = {
    id: 'mixed-new-import', filename: 'new.md', raw: 'new import',
    reason: 'New import', createdAt: now,
  };
  const existingSongBackup = backupSong('mixed-existing-song', 'Existing song', 'same song audio');
  const newSongBackup = backupSong('mixed-new-song', 'New song', 'new song audio');
  const existingSong = restoreBackupSong(existingSongBackup);
  await Promise.all([
    repository.saveReference(existingReference),
    repository.saveBook(existingBook),
    repository.saveSocial(existingSocial),
    repository.preserveImport(existingImport),
    contentRepository.saveSong(existingSong),
  ]);
  existingSongBackup.updatedAt = (await contentRepository.load()).songs.find(song => song.id === existingSong.id).updatedAt;

  const result = await repository.importWorkspace({
    references: [existingReference, newReference],
    books: [existingBook, newBook],
    socials: [existingSocial, newSocial],
    preservedImports: [existingImport, newImport],
    songs: [existingSongBackup, newSongBackup],
  });

  assert.deepEqual(result, { imported: 5, skipped: 5 });
  const restored = await workspaceSnapshot();
  assert.deepEqual(restored.references.sort((a, b) => a.id.localeCompare(b.id)), [existingReference, newReference].sort((a, b) => a.id.localeCompare(b.id)));
  assert.deepEqual(restored.books.sort((a, b) => a.id.localeCompare(b.id)), [existingBook, newBook].sort((a, b) => a.id.localeCompare(b.id)));
  assert.deepEqual(restored.socials.sort((a, b) => a.id.localeCompare(b.id)), [existingSocial, newSocial].sort((a, b) => a.id.localeCompare(b.id)));
  assert.deepEqual(restored.preservedImports.sort((a, b) => a.id.localeCompare(b.id)), [existingImport, newImport].sort((a, b) => a.id.localeCompare(b.id)));
  assert.deepEqual(restored.songs.map(song => [song.details.id, song.media.audio.text]).sort(([a], [b]) => a.localeCompare(b)), [
    ['mixed-existing-song', 'same song audio'],
    ['mixed-new-song', 'new song audio'],
  ]);
});

test('backup conflicts on changed accepted reviews for every material type without partial restore', async () => {
  const records = {
    references: {
      id: 'reviewed-reference-conflict',
      title: 'Reviewed source',
      content: 'Source text',
      tags: [],
      sourceFilename: 'source.md',
      createdAt: now,
      updatedAt: now,
      material: {
        kind: 'accepted',
        sourceIds: ['reference:source-1'],
        review: { reviewer: 'Editor', reviewedAt: '2026-11-05T16:45:00.000Z', note: 'Original decision.' },
        acceptedText: 'Reviewed source text.',
      },
      reviewHistory: [{
        reviewer: 'Earlier editor',
        reviewedAt: '2026-10-30T09:15:00.000Z',
        note: 'Earlier decision.',
        acceptedText: 'Earlier source wording.',
      }],
    },
    books: {
      id: 'reviewed-book-conflict',
      title: 'Reviewed manuscript',
      description: 'A reviewed work',
      content: 'Manuscript text',
      status: 'ready',
      createdAt: now,
      updatedAt: now,
      material: {
        kind: 'accepted',
        sourceIds: ['reference:source-1'],
        review: { reviewer: 'Editor', reviewedAt: '2026-11-05T16:45:00.000Z', note: 'Original decision.' },
        acceptedText: 'Reviewed manuscript text.',
      },
      reviewHistory: [{
        reviewer: 'Earlier editor',
        reviewedAt: '2026-10-30T09:15:00.000Z',
        note: 'Earlier decision.',
        acceptedText: 'Earlier manuscript text.',
      }],
    },
    socials: {
      id: 'reviewed-social-conflict',
      title: 'Reviewed social draft',
      platform: 'Instagram',
      content: 'Reviewed social text',
      status: 'ready',
      sourceId: 'reference:source-1',
      createdAt: now,
      updatedAt: now,
      material: {
        kind: 'accepted',
        sourceIds: ['reference:source-1'],
        review: { reviewer: 'Editor', reviewedAt: '2026-11-05T16:45:00.000Z', note: 'Original decision.' },
        acceptedText: 'Reviewed social text.',
      },
      reviewHistory: [{
        reviewer: 'Earlier editor',
        reviewedAt: '2026-10-30T09:15:00.000Z',
        note: 'Earlier decision.',
        acceptedText: 'Earlier social wording.',
      }],
    },
  };
  const changes = [
    ['current review', (record) => ({
      ...record,
      material: { ...record.material, review: { ...record.material.review, note: 'Changed decision.' } },
    })],
    ['review history', (record) => ({
      ...record,
      reviewHistory: [{ ...record.reviewHistory[0], acceptedText: 'Changed earlier text.' }],
    })],
  ];

  for (const [collection, accepted] of Object.entries(records)) {
    for (const [changedDetail, changeReview] of changes) {
      await repository.clear();
      await repository[
        collection === 'references' ? 'saveReference' : collection === 'books' ? 'saveBook' : 'saveSocial'
      ](accepted);
      const suffix = `${collection}-${changedDetail.replace(' ', '-')}`;
      const newReference = reference(`new-reference-before-${suffix}`);
      const newBook = {
        id: `new-book-before-${suffix}`,
        title: 'New book',
        description: '',
        content: 'New book text',
        status: 'draft',
        createdAt: now,
        updatedAt: now,
      };
      const newSocial = {
        id: `new-social-before-${suffix}`,
        title: 'New social',
        platform: 'Instagram',
        content: 'New social text',
        status: 'draft',
        sourceId: null,
        createdAt: now,
        updatedAt: now,
      };
      const newImport = {
        id: `new-import-before-${suffix}`,
        filename: 'new.md',
        raw: 'new imported text',
        reason: 'New import',
        createdAt: now,
      };
      const newSong = backupSong(`new-song-${suffix}`, 'New song', 'new audio');
      const payload = createBackup({
        references: [collection === 'references' ? changeReview(accepted) : newReference],
        books: [collection === 'books' ? changeReview(accepted) : newBook],
        socials: [collection === 'socials' ? changeReview(accepted) : newSocial],
        preservedImports: [newImport],
      }, [newSong]);
      const validated = validation.validateBackup(JSON.stringify(payload));

      const recordLabel = {
        references: 'reference',
        books: 'book draft',
        socials: 'social draft',
      }[collection];
      await assert.rejects(
        repository.importWorkspace(validated),
        new RegExp(`saved review on ${recordLabel} “${accepted.id}” differs from this backup`),
      );

      const restored = await repository.load();
      assert.deepEqual(restored.references, collection === 'references' ? [accepted] : [], `${suffix}: references must not be partially imported`);
      assert.deepEqual(restored.books, collection === 'books' ? [accepted] : [], `${suffix}: books must not be partially imported`);
      assert.deepEqual(restored.socials, collection === 'socials' ? [accepted] : [], `${suffix}: social drafts must not be partially imported`);
      assert.deepEqual(restored.preservedImports, [], `${suffix}: preserved imports must not be partially imported`);
      assert.deepEqual((await contentRepository.load()).songs, [], `${suffix}: new songs must be rolled back`);
    }
  }
});

test('repeated backup restore skips accepted material without changing current or historical reviews', async () => {
  await repository.clear();
  const source = reference('source-1');
  const accepted = {
    id: 'book-accepted',
    title: 'Reviewed manuscript',
    description: 'A reviewed work',
    content: 'Manuscript text',
    status: 'ready',
    createdAt: now,
    updatedAt: now,
    material: {
      kind: 'accepted',
      sourceIds: ['reference:source-1', 'headwaters-work:work-7'],
      review: { reviewer: 'Editor', reviewedAt: '2026-11-05T16:45:00.000Z', note: 'The source passage supports this reading.' },
      acceptedText: 'Reviewed manuscript text.',
    },
    reviewHistory: [{ reviewer: 'Earlier editor', reviewedAt: '2026-10-30T09:15:00.000Z', note: 'Initial review against the first source.', acceptedText: 'Earlier manuscript text.' }],
  };
  const originalWorkspace = {
    references: [source],
    books: [accepted],
    socials: [],
    preservedImports: [],
  };
  const exported = JSON.stringify(createBackup(originalWorkspace));
  const validated = validation.validateBackup(exported);

  assert.deepEqual(await repository.importWorkspace(validated), { imported: 2, skipped: 0 });
  const restored = await repository.load();
  assert.deepEqual(restored.references, originalWorkspace.references);
  assert.deepEqual(restored.books, originalWorkspace.books);
  assert.equal(restored.books[0].material.kind, 'accepted');
  assert.deepEqual(restored.books[0].material.sourceIds, accepted.material.sourceIds);
  assert.deepEqual(restored.books[0].material.review, accepted.material.review);
  assert.equal(restored.books[0].material.acceptedText, accepted.material.acceptedText);
  assert.deepEqual(restored.books[0].reviewHistory, accepted.reviewHistory);

  assert.deepEqual(await repository.importWorkspace(validated), { imported: 0, skipped: 2 });
  const afterRepeatedRestore = await repository.load();
  assert.deepEqual(afterRepeatedRestore.references, originalWorkspace.references);
  assert.deepEqual(afterRepeatedRestore.books, originalWorkspace.books);
});

test('accepted references and social drafts keep source links and review history through backup restore', async () => {
  await repository.clear();
  const source = reference('backup-source');
  const acceptedReference = {
    ...reference('accepted-reference', 'Reviewed reference'),
    content: 'A source-grounded reference note.',
    material: {
      kind: 'accepted',
      sourceIds: ['headwaters-work:work-12'],
      review: {
        reviewer: 'Reference editor',
        reviewedAt: '2026-11-04T15:30:00.000Z',
        note: 'Verified against the original work.',
      },
      acceptedText: 'The accepted reference wording.',
    },
    reviewHistory: [{
      reviewer: 'Earlier reference editor',
      reviewedAt: '2026-10-24T09:00:00.000Z',
      note: 'Initial source check.',
      acceptedText: 'Earlier reference wording.',
    }],
  };
  const acceptedSocial = {
    id: 'accepted-social',
    title: 'Reviewed social draft',
    platform: 'Instagram',
    content: 'A source-grounded social draft.',
    status: 'ready',
    sourceId: source.id,
    createdAt: '2026-10-25T12:00:00.000Z',
    updatedAt: '2026-11-05T10:00:00.000Z',
    material: {
      kind: 'accepted',
      sourceIds: [`reference:${source.id}`],
      review: {
        reviewer: 'Social editor',
        reviewedAt: '2026-11-05T09:45:00.000Z',
        note: 'The wording is supported by the reference.',
      },
      acceptedText: 'The accepted social wording.',
    },
    reviewHistory: [{
      reviewer: 'Earlier social editor',
      reviewedAt: '2026-10-26T08:15:00.000Z',
      note: 'First review of this draft.',
      acceptedText: 'Earlier social wording.',
    }],
  };
  const originalWorkspace = {
    references: [source, acceptedReference],
    books: [],
    socials: [acceptedSocial],
    preservedImports: [],
  };

  const exported = JSON.stringify(createBackup(originalWorkspace));
  const validated = validation.validateBackup(exported);
  assert.deepEqual(await repository.importWorkspace(validated), { imported: 3, skipped: 0 });

  const restored = await repository.load();
  assert.deepEqual(
    restored.references.sort((left, right) => left.id.localeCompare(right.id)),
    [...originalWorkspace.references].sort((left, right) => left.id.localeCompare(right.id)),
  );
  assert.deepEqual(restored.socials, originalWorkspace.socials);
});

test('version 1 backups without songs restore text and review history without changing songs', async () => {
  await repository.clear();
  const existingSong = newSongProject();
  existingSong.id = 'song-before-legacy-restore';
  existingSong.title = 'Keep this song';
  existingSong.audio = new Blob(['existing audio'], { type: 'audio/mpeg' });
  existingSong.audioName = 'existing.mp3';
  await contentRepository.saveSong(existingSong);

  // This is the pre-media backup shape: formatVersion 1 and no songs property.
  const legacyBackup = JSON.stringify({
    application: 'Aquifer',
    formatVersion: 1,
    exportedAt: now,
    references: [{
      ...reference('legacy-reference'),
      reviewHistory: [{ reviewer: 'Reference editor', reviewedAt: '2026-10-15T10:00:00.000Z', note: 'Checked the source text.' }],
    }],
    books: [{
      id: 'legacy-book-draft',
      title: 'Legacy book draft',
      description: 'A draft from an older backup.',
      content: 'Draft wording from the old backup.',
      status: 'in-progress',
      createdAt: '2026-10-10T10:00:00.000Z',
      updatedAt: '2026-10-20T10:00:00.000Z',
      material: { kind: 'proposal', sourceIds: ['reference:legacy-reference'] },
      reviewHistory: [{
        reviewer: 'Earlier editor',
        reviewedAt: '2026-10-18T10:00:00.000Z',
        acceptedText: 'Earlier reviewed wording.',
      }],
    }],
    socials: [{
      id: 'legacy-social-draft',
      title: 'Legacy social draft',
      platform: 'Instagram',
      content: 'A saved social draft.',
      status: 'draft',
      sourceId: 'legacy-reference',
      createdAt: '2026-10-12T10:00:00.000Z',
      updatedAt: '2026-10-22T10:00:00.000Z',
      reviewHistory: [{ reviewer: 'Social editor', reviewedAt: '2026-10-21T10:00:00.000Z' }],
    }],
    preservedImports: [],
  });
  const validated = validation.validateBackup(legacyBackup);
  assert.equal(validated.formatVersion, 1);
  assert.equal(Object.hasOwn(validated, 'songs'), false);

  const result = await repository.importWorkspace(validated);
  assert.deepEqual(result, { imported: 3, skipped: 0 });
  const restored = await repository.load();
  assert.deepEqual(restored.references, JSON.parse(legacyBackup).references);
  assert.deepEqual(restored.books, JSON.parse(legacyBackup).books);
  assert.deepEqual(restored.socials, JSON.parse(legacyBackup).socials);
  assert.deepEqual(restored.references[0].reviewHistory, JSON.parse(legacyBackup).references[0].reviewHistory);
  assert.deepEqual(restored.books[0].reviewHistory, JSON.parse(legacyBackup).books[0].reviewHistory);
  assert.deepEqual(restored.socials[0].reviewHistory, JSON.parse(legacyBackup).socials[0].reviewHistory);

  const songsAfter = (await contentRepository.load()).songs;
  assert.equal(songsAfter.length, 1);
  assert.equal(songsAfter[0].id, existingSong.id);
  assert.equal(songsAfter[0].title, existingSong.title);
  assert.equal(songsAfter[0].audioName, existingSong.audioName);
  assert.equal(await songsAfter[0].audio.text(), 'existing audio');
});

test('mixed version 1 backup restore counts identical records as skipped and new records as imported', async () => {
  await repository.clear();
  const existingReference = reference('legacy-existing-reference', 'Already saved');
  const newReference = reference('legacy-new-reference', 'New from old backup');
  await repository.saveReference(existingReference);

  // This is the pre-media backup shape: formatVersion 1 and no songs property.
  const legacyBackup = JSON.stringify({
    application: 'Aquifer',
    formatVersion: 1,
    exportedAt: now,
    references: [existingReference, newReference],
    books: [],
    socials: [],
    preservedImports: [],
  });
  const validated = validation.validateBackup(legacyBackup);
  assert.equal(validated.formatVersion, 1);
  assert.equal(Object.hasOwn(validated, 'songs'), false);

  assert.deepEqual(await repository.importWorkspace(validated), { imported: 1, skipped: 1 });
  const restored = await repository.load();
  assert.deepEqual(
    restored.references.sort((left, right) => left.id.localeCompare(right.id)),
    [existingReference, newReference].sort((left, right) => left.id.localeCompare(right.id)),
  );
});

test('malformed review metadata rejects a backup before changing existing workspace data', async () => {
  await repository.clear();
  const existing = reference('already-saved', 'Keep this record');
  await repository.saveReference(existing);
  const malformed = JSON.stringify(createBackup({
    references: [reference('valid-addition')],
    books: [{
      id: 'bad-review',
      title: 'Invalid accepted record',
      description: '',
      content: 'Text',
      status: 'ready',
      createdAt: now,
      updatedAt: now,
      material: {
        kind: 'accepted',
        sourceIds: ['reference:already-saved'],
        review: { reviewer: 'Editor', reviewedAt: 'not-a-date' },
      },
    }],
    socials: [],
    preservedImports: [],
  }));

  assert.throws(() => validation.validateBackup(malformed), /review date must be a valid date/);
  assert.deepEqual(await repository.load(), {
    references: [existing],
    books: [],
    socials: [],
    preservedImports: [],
  });
});

test('a text quota failure rolls back incoming media and preserves every saved record', async () => {
  await repository.clear();
  const existingReference = reference('existing-reference');
  const existingBook = {
    id: 'existing-book', title: 'Saved book', description: 'Saved description',
    content: 'Saved book text', status: 'ready', createdAt: now, updatedAt: now,
  };
  const existingSocial = {
    id: 'existing-social', title: 'Saved social', platform: 'Instagram',
    content: 'Saved social text', status: 'ready', sourceId: null, createdAt: now, updatedAt: now,
  };
  const existingSong = newSongProject();
  existingSong.id = 'existing-song';
  existingSong.title = 'Saved song';
  existingSong.audio = new Blob(['saved song audio'], { type: 'audio/mpeg' });
  existingSong.audioName = 'saved.mp3';
  await Promise.all([
    repository.saveReference(existingReference),
    repository.saveBook(existingBook),
    repository.saveSocial(existingSocial),
    contentRepository.saveSong(existingSong),
  ]);
  const before = await workspaceSnapshot();
  const originalAdd = IDBObjectStore.prototype.add;
  const quotaError = new DOMException('Simulated text storage quota failure', 'QuotaExceededError');
  const newSong = backupSong('incoming-song', 'Incoming song', 'incoming song audio');
  let calls = 0;
  IDBObjectStore.prototype.add = function (...args) {
    if (this.name !== 'songs' && ++calls === 2) throw quotaError;
    return originalAdd.apply(this, args);
  };
  try {
    await assert.rejects(
      repository.importWorkspace({
        references: [reference('incoming-reference')],
        books: [{
          id: 'incoming-book', title: 'Incoming book', description: '',
          content: 'Incoming text', status: 'draft', createdAt: now, updatedAt: now,
        }],
        socials: [{
          id: 'incoming-social', title: 'Incoming social', platform: 'Instagram',
          content: 'Incoming post', status: 'draft', sourceId: null, createdAt: now, updatedAt: now,
        }],
        songs: [newSong],
      }),
      error => error === quotaError,
    );
  } finally {
    IDBObjectStore.prototype.add = originalAdd;
  }
  assert.deepEqual(await workspaceSnapshot(), before);
});

test('a media quota failure preserves all existing records and rejects with the quota error', async () => {
  await repository.clear();
  const existingReference = reference('media-existing-reference');
  const existingBook = {
    id: 'media-existing-book', title: 'Saved book', description: 'Saved description',
    content: 'Saved book text', status: 'ready', createdAt: now, updatedAt: now,
  };
  const existingSocial = {
    id: 'media-existing-social', title: 'Saved social', platform: 'Instagram',
    content: 'Saved social text', status: 'ready', sourceId: null, createdAt: now, updatedAt: now,
  };
  const existingSong = newSongProject();
  existingSong.id = 'media-existing-song';
  existingSong.title = 'Saved song';
  existingSong.audio = new Blob(['saved song audio'], { type: 'audio/mpeg' });
  existingSong.audioName = 'saved.mp3';
  await Promise.all([
    repository.saveReference(existingReference),
    repository.saveBook(existingBook),
    repository.saveSocial(existingSocial),
    contentRepository.saveSong(existingSong),
  ]);
  const before = await workspaceSnapshot();
  const incomingSong = backupSong('media-incoming-song', 'Incoming song', 'incoming song audio');
  const quotaError = new DOMException('Simulated song storage quota failure', 'QuotaExceededError');
  const originalAdd = IDBObjectStore.prototype.add;
  IDBObjectStore.prototype.add = function (...args) {
    if (this.name === 'songs') throw quotaError;
    return originalAdd.apply(this, args);
  };

  try {
    await assert.rejects(
      repository.importWorkspace({
        references: [reference('media-incoming-reference')],
        books: [{
          id: 'media-incoming-book', title: 'Incoming book', description: '',
          content: 'Incoming text', status: 'draft', createdAt: now, updatedAt: now,
        }],
        socials: [{
          id: 'media-incoming-social', title: 'Incoming social', platform: 'Instagram',
          content: 'Incoming post', status: 'draft', sourceId: null, createdAt: now, updatedAt: now,
        }],
        songs: [incomingSong],
      }),
      error => error === quotaError,
    );
  } finally {
    IDBObjectStore.prototype.add = originalAdd;
  }

  assert.deepEqual(await workspaceSnapshot(), before);
});

test('workspace backups round-trip song media, filenames, lyrics, and review data', async () => {
  await repository.clear();
  const song = newSongProject();
  song.id = 'song-with-media';
  song.title = 'Backup song';
  song.album = 'Water Songs';
  song.creator = 'Our Headwaters';
  song.lyrics = 'Lyrics remain unchanged.';
  song.audio = new Blob(['main mp3'], { type: 'audio/mpeg' });
  song.audioName = 'main-song.mp3';
  song.cover = new Blob(['cover image'], { type: 'image/png' });
  song.coverName = 'cover-art.png';
  song.archived = true;
  song.trackType = 'soundbite';
  song.video = new Blob(['Suno mp4'], { type: 'video/mp4' });
  song.videoName = 'suno-export.mp4';
  song.coverVideo = true;
  song.sourceAudio = new Blob(['source mp3'], { type: 'audio/mpeg' });
  song.sourceAudioName = 'source-audio.mp3';
  song.mixedAudio = new Blob(['mixed mp3'], { type: 'audio/mpeg' });
  song.mixedAudioName = 'song-mix.mp3';
  song.mixInstructions = 'Start together; let the background finish naturally while the main continues.';
  song.mixLeadSourceId = 'song-lead';
  song.mixBackgroundSourceId = 'song-background';
  song.mixSourceTitle = 'Universe is a big fan';
  song.mixLayerBaseId = 'instrumental-source';
  song.mixLayerBaseTitle = 'Workout instrumental';
  song.mixLayerSourceIds = ['bite-one', 'bite-two'];
  song.mixLayerSourceTitles = ['Soundbite one', 'Soundbite two'];
  song.mixLayerStartSeconds = [0, 23];
  song.mixLayerTrimStartSeconds = [1.5, 2];
  song.mixLayerTrimEndSeconds = [8.5, 0];
  song.mixLayerVolumes = [0.35, 0.9];
  song.mixInstrumentalVolume = 0.45;
  song.mixSoundbiteVolume = 0.8;
  song.mixCutSeconds = 90.866;
  song.mixCutTrack = 'background';
  song.mixCutMode = 'natural_end';
  song.videoMixSourceIds = ['video-source'];
  song.videoMixSourceTitles = ['Video source'];
  song.videoMixAudioMode = 'blend';
  song.videoMixSoundtrackSourceId = 'soundtrack-source';
  song.videoMixClipVolume = 0.65;
  song.videoMixSoundtrackVolume = 0.3;
  await contentRepository.saveSong(song);
  const acceptedBook = {
    id: 'reviewed-book', title: 'Reviewed draft', description: '', content: 'Accepted wording',
    status: 'ready', createdAt: now, updatedAt: now,
    material: { kind: 'accepted', sourceIds: ['reference:ref-source'], review: { reviewer: 'Editor', reviewedAt: now }, acceptedText: 'Accepted wording' },
    reviewHistory: [{ reviewer: 'Earlier editor', reviewedAt: now, acceptedText: 'Earlier wording' }],
  };
  const sourceWorkspace = {
    references: [reference('ref-source')], books: [acceptedBook], socials: [], preservedImports: [],
  };

  const exported = createBackup(sourceWorkspace, await contentRepository.exportSongs());
  const validated = validation.validateBackup(JSON.stringify(exported));
  const tooManyLayerSources = {
    ...exported,
    songs: exported.songs.map(item => ({
      ...item,
      mixLayerSourceIds: Array.from({ length: 13 }, (_, index) => `soundbite-${index}`),
      mixLayerStartSeconds: Array.from({ length: 13 }, (_, index) => index),
    })),
  };
  assert.throws(() => validation.validateBackup(JSON.stringify(tooManyLayerSources)), /no more than 12 items/);
  const invalidLayerStart = {
    ...exported,
    songs: exported.songs.map(item => ({ ...item, mixLayerStartSeconds: [-1, 23] })),
  };
  assert.throws(() => validation.validateBackup(JSON.stringify(invalidLayerStart)), /nonnegative numbers/);
  assert.throws(() => validation.validateBackup(JSON.stringify({
    ...exported,
    songs: exported.songs.map(item => ({ ...item, mixLayerTrimStartSeconds: [1.5] })),
  })), /must match its soundbite sources/);
  assert.throws(() => validation.validateBackup(JSON.stringify({
    ...exported,
    songs: exported.songs.map(item => ({ ...item, mixLayerTrimStartSeconds: [9, 2], mixLayerTrimEndSeconds: [8, 0] })),
  })), /later than their trim-in/);
  const invalidLayerVolumes = {
    ...exported,
    songs: exported.songs.map(item => ({ ...item, mixLayerVolumes: [0.35] })),
  };
  assert.throws(() => validation.validateBackup(JSON.stringify(invalidLayerVolumes)), /must match its soundbite sources/);
  assert.throws(() => validation.validateBackup(JSON.stringify({
    ...exported,
    songs: exported.songs.map(item => ({ ...item, videoMixClipVolume: 1.01 })),
  })), /videoMixClipVolume must be between 0 and 1/);
  const invalidTrackType = {
    ...exported,
    songs: exported.songs.map(item => ({ ...item, trackType: 'instrumental-ish' })),
  };
  assert.throws(() => validation.validateBackup(JSON.stringify(invalidTrackType)), /trackType is not supported/);
  await repository.clear();
  const result = await repository.importWorkspace(validated);
  assert.deepEqual(result, { imported: 3, skipped: 0 });
  assert.deepEqual(await repository.importWorkspace(validated), { imported: 0, skipped: 3 });

  const restoredSong = (await contentRepository.load()).songs.find(item => item.id === song.id);
  assert.equal(restoredSong.lyrics, song.lyrics);
  assert.equal(restoredSong.album, song.album);
  assert.equal(restoredSong.creator, song.creator);
  assert.equal(restoredSong.archived, true);
  assert.equal(restoredSong.videoMixAudioMode,'blend');
  assert.equal(restoredSong.videoMixClipVolume,0.65);
  assert.equal(restoredSong.videoMixSoundtrackVolume,0.3);
  assert.deepEqual(restoredSong.videoMixSourceIds,['video-source']);
  assert.equal(restoredSong.videoMixSoundtrackSourceId,'soundtrack-source');
  assert.equal(restoredSong.trackType, song.trackType);
  assert.equal(restoredSong.audioName, 'main-song.mp3');
  assert.equal(await restoredSong.audio.text(), 'main mp3');
  assert.equal(restoredSong.coverName, 'cover-art.png');
  assert.equal(await restoredSong.cover.text(), 'cover image');
  assert.equal(restoredSong.videoName, 'suno-export.mp4');
  assert.equal(await restoredSong.video.text(), 'Suno mp4');
  assert.equal(restoredSong.coverVideo, song.coverVideo);
  assert.equal(restoredSong.sourceAudioName, 'source-audio.mp3');
  assert.equal(await restoredSong.sourceAudio.text(), 'source mp3');
  assert.equal(restoredSong.mixedAudioName, 'song-mix.mp3');
  assert.equal(await restoredSong.mixedAudio.text(), 'mixed mp3');
  assert.equal(restoredSong.mixInstructions, song.mixInstructions);
  assert.equal(restoredSong.mixLeadSourceId, song.mixLeadSourceId);
  assert.equal(restoredSong.mixBackgroundSourceId, song.mixBackgroundSourceId);
  assert.equal(restoredSong.mixSourceTitle, song.mixSourceTitle);
  assert.equal(restoredSong.mixLayerBaseId, song.mixLayerBaseId);
  assert.equal(restoredSong.mixLayerBaseTitle, song.mixLayerBaseTitle);
  assert.deepEqual(restoredSong.mixLayerSourceIds, song.mixLayerSourceIds);
  assert.deepEqual(restoredSong.mixLayerSourceTitles, song.mixLayerSourceTitles);
  assert.deepEqual(restoredSong.mixLayerStartSeconds, song.mixLayerStartSeconds);
  assert.deepEqual(restoredSong.mixLayerTrimStartSeconds, song.mixLayerTrimStartSeconds);
  assert.deepEqual(restoredSong.mixLayerTrimEndSeconds, song.mixLayerTrimEndSeconds);
  assert.deepEqual(restoredSong.mixLayerVolumes, song.mixLayerVolumes);
  assert.equal(restoredSong.mixInstrumentalVolume, song.mixInstrumentalVolume);
  assert.equal(restoredSong.mixSoundbiteVolume, song.mixSoundbiteVolume);
  assert.equal(restoredSong.mixCutSeconds, song.mixCutSeconds);
  assert.equal(restoredSong.mixCutTrack, song.mixCutTrack);
  assert.equal(restoredSong.mixCutMode, song.mixCutMode);
  const restoredWorkspace = await repository.load();
  assert.deepEqual(restoredWorkspace.books[0].material, acceptedBook.material);
  assert.deepEqual(restoredWorkspace.books[0].reviewHistory, acceptedBook.reviewHistory);
});

test('mixed song-media backups preserve accepted reference, book, and social review history', async () => {
  await repository.clear();
  const source = reference('combined-source-reference', 'Combined source');
  const acceptedReference = {
    ...reference('combined-accepted-reference', 'Reviewed reference'),
    content: 'A source-grounded reference note.',
    material: {
      kind: 'accepted',
      sourceIds: [`reference:${source.id}`],
      review: { reviewer: 'Reference editor', reviewedAt: '2026-11-04T15:30:00.000Z', note: 'Verified against the source.' },
      acceptedText: 'Accepted reference wording.',
    },
    reviewHistory: [{
      reviewer: 'Earlier reference editor',
      reviewedAt: '2026-10-24T09:00:00.000Z',
      note: 'Initial source check.',
      acceptedText: 'Earlier reference wording.',
    }],
  };
  const acceptedBook = {
    id: 'combined-accepted-book',
    title: 'Reviewed book',
    description: 'A source-grounded work',
    content: 'Accepted book wording.',
    status: 'ready',
    createdAt: now,
    updatedAt: now,
    material: {
      kind: 'accepted',
      sourceIds: [`reference:${source.id}`, 'headwaters-work:combined-book-source'],
      review: { reviewer: 'Book editor', reviewedAt: '2026-11-05T16:45:00.000Z', note: 'Checked against both sources.' },
      acceptedText: 'Accepted book wording.',
    },
    reviewHistory: [{
      reviewer: 'Earlier book editor',
      reviewedAt: '2026-10-30T09:15:00.000Z',
      note: 'Initial book review.',
      acceptedText: 'Earlier book wording.',
    }],
  };
  const acceptedSocial = {
    id: 'combined-accepted-social',
    title: 'Reviewed social draft',
    platform: 'Instagram',
    content: 'A source-grounded social draft.',
    status: 'ready',
    sourceId: source.id,
    createdAt: now,
    updatedAt: now,
    material: {
      kind: 'accepted',
      sourceIds: [`reference:${source.id}`],
      review: { reviewer: 'Social editor', reviewedAt: '2026-11-05T09:45:00.000Z', note: 'The wording is supported by the reference.' },
      acceptedText: 'Accepted social wording.',
    },
    reviewHistory: [{
      reviewer: 'Earlier social editor',
      reviewedAt: '2026-10-26T08:15:00.000Z',
      note: 'First review of this draft.',
      acceptedText: 'Earlier social wording.',
    }],
  };
  const song = newSongProject();
  song.id = 'combined-review-song';
  song.title = 'Song with accepted material';
  song.audio = new Blob(['restored song audio'], { type: 'audio/mpeg' });
  song.audioName = 'combined-review-song.mp3';
  await contentRepository.saveSong(song);

  const originalWorkspace = {
    references: [source, acceptedReference],
    books: [acceptedBook],
    socials: [acceptedSocial],
    preservedImports: [],
  };
  const exported = createBackup(originalWorkspace, await contentRepository.exportSongs());
  const validated = validation.validateBackup(JSON.stringify(exported));
  assert.deepEqual(validated.references, originalWorkspace.references);
  assert.deepEqual(validated.books, originalWorkspace.books);
  assert.deepEqual(validated.socials, originalWorkspace.socials);
  assert.equal(validated.songs.length, 1);

  await repository.clear();
  assert.deepEqual(await repository.importWorkspace(validated), { imported: 5, skipped: 0 });

  const restoredWorkspace = await repository.load();
  assert.deepEqual(
    restoredWorkspace.references.sort((left, right) => left.id.localeCompare(right.id)),
    [...originalWorkspace.references].sort((left, right) => left.id.localeCompare(right.id)),
  );
  assert.deepEqual(restoredWorkspace.books, originalWorkspace.books);
  assert.deepEqual(restoredWorkspace.socials, originalWorkspace.socials);
  for (const [restored, expected] of [
    [restoredWorkspace.references.find(item => item.id === acceptedReference.id), acceptedReference],
    [restoredWorkspace.books[0], acceptedBook],
    [restoredWorkspace.socials[0], acceptedSocial],
  ]) {
    assert.equal(restored.material.kind, 'accepted');
    assert.deepEqual(restored.material.sourceIds, expected.material.sourceIds);
    assert.deepEqual(restored.material.review, expected.material.review);
    assert.equal(restored.material.acceptedText, expected.material.acceptedText);
    assert.deepEqual(restored.reviewHistory, expected.reviewHistory);
  }

  const restoredSong = (await contentRepository.load()).songs.find(item => item.id === song.id);
  assert.equal(restoredSong.audioName, song.audioName);
  assert.equal(await restoredSong.audio.text(), 'restored song audio');
});

test('backup export and restore keep layered mix sources and archived originals linked', async () => {
  await repository.clear();
  await contentRepository.clear();
  const instrumental = newSongProject();
  instrumental.id = 'backup-mix-instrumental';
  instrumental.title = 'Morning Current';
  instrumental.audio = new Blob(['instrumental MP3'], { type: 'audio/mpeg' });
  instrumental.audioName = 'morning-current.mp3';
  const firstBite = newSongProject();
  firstBite.id = 'backup-mix-bite-one';
  firstBite.title = 'Carry the Light';
  firstBite.audio = new Blob(['first source MP3'], { type: 'audio/mpeg' });
  firstBite.audioName = 'carry-the-light.mp3';
  firstBite.archived = true;
  const secondBite = newSongProject();
  secondBite.id = 'backup-mix-bite-two';
  secondBite.title = 'Find the Shore';
  secondBite.audio = new Blob(['second source MP3'], { type: 'audio/mpeg' });
  secondBite.audioName = 'find-the-shore.mp3';
  secondBite.archived = true;
  const mix = newSongProject();
  mix.id = 'backup-layered-mix';
  mix.title = 'Morning Current + 2 soundbites';
  mix.audio = new Blob(['rendered MP3'], { type: 'audio/mpeg' });
  mix.audioName = 'morning-current-layered.mp3';
  mix.mixLayerBaseId = instrumental.id;
  mix.mixLayerBaseTitle = instrumental.title;
  mix.mixLayerSourceIds = [firstBite.id, secondBite.id];
  mix.mixLayerSourceTitles = [firstBite.title, secondBite.title];
  mix.mixLayerStartSeconds = [0, 9];
  await contentRepository.saveSongs([instrumental, firstBite, secondBite, mix]);

  const backupData = createBackup(
    { references: [], books: [], socials: [], preservedImports: [] },
    await contentRepository.exportSongs(),
  );
  const validated = validation.validateBackup(JSON.stringify(backupData));
  await repository.clear();
  await contentRepository.clear();
  const result = await repository.importWorkspace(validated);
  assert.equal(result.imported, 4);

  const restored = (await contentRepository.load()).songs;
  const restoredMix = restored.find(song => song.id === mix.id);
  assert.equal(restoredMix?.audio.type, 'audio/mpeg');
  assert.equal(restoredMix?.audioName, mix.audioName);
  assert.equal(await restoredMix?.audio.text(), 'rendered MP3');
  assert.equal(restoredMix?.mixLayerBaseId, instrumental.id);
  assert.equal(restoredMix?.mixLayerBaseTitle, instrumental.title);
  assert.deepEqual(restoredMix?.mixLayerSourceIds, [firstBite.id, secondBite.id]);
  assert.deepEqual(restoredMix?.mixLayerSourceTitles, [firstBite.title, secondBite.title]);
  assert.deepEqual(restoredMix?.mixLayerStartSeconds, [0, 9]);
  for (const source of [instrumental, firstBite, secondBite]) {
    const restoredSource = restored.find(song => song.id === source.id);
    assert.equal(restoredSource?.title, source.title);
    assert.equal(restoredSource?.audioName, source.audioName);
    assert.equal(await restoredSource?.audio.text(), await source.audio.text());
  }
  assert.equal(restored.find(song => song.id === instrumental.id)?.archived, false);
  assert.equal(restored.find(song => song.id === firstBite.id)?.archived, true);
  assert.equal(restored.find(song => song.id === secondBite.id)?.archived, true);
});

test('invalid song media is rejected before any workspace or song records are changed', async () => {
  await repository.clear();
  const existing = reference('already-saved', 'Keep this reference');
  await repository.saveReference(existing);
  const existingSong = newSongProject();
  existingSong.id = 'already-saved-song';
  existingSong.audio = new Blob(['keep audio'], { type: 'audio/mpeg' });
  existingSong.audioName = 'keep.mp3';
  await contentRepository.saveSong(existingSong);
  const badSong = {
    ...newSongProject(),
    id: 'invalid-import',
    audioName: 'broken.mp3',
    audio: { name: 'broken.mp3', type: 'audio/mpeg', data: 'not base64!' },
  };

  assert.throws(() => validation.validateBackup(JSON.stringify(createBackup({
    references: [reference('new-reference')], books: [], socials: [], preservedImports: [],
  }, [badSong]))), /valid base64/);
  await assert.rejects(repository.importWorkspace({
    references: [reference('new-reference')],
    songs: [badSong],
  }), /Invalid character|base64/);
  assert.deepEqual(await repository.load(), {
    references: [existing], books: [], socials: [], preservedImports: [],
  });
  const songsAfter = (await contentRepository.load()).songs;
  assert.equal(songsAfter.length, 1);
  assert.equal(songsAfter[0].id, existingSong.id);
  assert.equal(await songsAfter[0].audio.text(), 'keep audio');
});

test('validates KITT conversation entries strictly and previews their count', () => {
  const validKitt = [
    { id: 'kitt-u1', role: 'you', text: 'Where is the boundary stated?', createdAt: now, sources: [] },
    {
      id: 'kitt-a1',
      role: 'kitt',
      text: 'I found these passages in your current local notes and drafts.',
      createdAt: '2026-11-06T12:01:00.000Z',
      sources: [
        {
          kind: 'reference',
          id: 'ref-1',
          title: 'Source',
          excerpt: 'Source text',
          rootId: 'root-1',
          rootVersion: '1',
          sourceCitation: 'source.md',
          communityId: 'comm-1',
          communityName: 'Community',
          localRegisterName: 'Register',
          localStatus: 'accepted',
        },
        { kind: 'book', id: 'book-1', title: 'Draft', excerpt: 'Chapter excerpt' },
      ],
    },
  ];
  const v3 = JSON.stringify(createBackup({ references: [reference('ref-1')], books: [], socials: [], preservedImports: [] }, [], undefined, validKitt));
  const validated = validation.validateBackup(v3);
  assert.deepEqual(validated.kittEntries, validKitt);
  const preview = validation.buildBackupPreview(validated, new TextEncoder().encode(v3).byteLength);
  assert.equal(preview.kittEntryCount, 2);

  const withKitt = (kittEntries) => JSON.stringify({
    application: 'Aquifer',
    formatVersion: 3,
    exportedAt: now,
    references: [],
    books: [],
    socials: [],
    preservedImports: [],
    songs: [],
    kittEntries,
  });

  assert.throws(() => validation.validateBackup(JSON.stringify({
    application: 'Aquifer', formatVersion: 3, exportedAt: now,
    references: [], books: [], socials: [], preservedImports: [], songs: [],
  })), /missing a valid “kittEntries” collection/);
  assert.throws(() => validation.validateBackup(JSON.stringify({
    application: 'Aquifer', formatVersion: 2, exportedAt: now,
    references: [], books: [], socials: [], preservedImports: [], songs: [], kittEntries: 'not-a-list',
  })), /KITT conversation collection must be a list/);
  assert.throws(() => validation.validateBackup(withKitt([{ ...validKitt[0], id: '' }])), /ID cannot be empty/);
  assert.throws(() => validation.validateBackup(withKitt([{ ...validKitt[0], role: 'system' }])), /unsupported role/);
  assert.throws(() => validation.validateBackup(withKitt([{ ...validKitt[0], text: '' }])), /text cannot be empty/);
  assert.throws(() => validation.validateBackup(withKitt([{ ...validKitt[0], createdAt: 'not-a-timestamp' }])), /valid date/);
  assert.throws(() => validation.validateBackup(withKitt([{ ...validKitt[0], sources: 'none' }])), /sources must be a list/);
  assert.throws(() => validation.validateBackup(withKitt([{
    ...validKitt[1],
    sources: [{ kind: 'unknown', id: 'ref-1', title: 'Source', excerpt: 'Text' }],
  }])), /unsupported type/);
  assert.throws(() => validation.validateBackup(withKitt([{
    ...validKitt[1],
    sources: [{ kind: 'reference', id: '', title: 'Source', excerpt: 'Text' }],
  }])), /ID cannot be empty/);
  assert.throws(() => validation.validateBackup(withKitt([{
    ...validKitt[1],
    sources: [{ kind: 'reference', id: 'ref-1', title: 'Source', excerpt: 'Text', localStatus: ['draft'] }],
  }])), /unsupported local status/);
  assert.throws(() => validation.validateBackup(withKitt([{
    ...validKitt[1],
    sources: [
      { kind: 'reference', id: 'ref-1', title: 'Source', excerpt: 'Text' },
      { kind: 'reference', id: 'ref-1', title: 'Source', excerpt: 'Text' },
    ],
  }])), /duplicate source link/);
  assert.throws(() => validation.validateBackup(withKitt([validKitt[0], validKitt[0]])), /duplicate KITT entry ID/);

  const tooManyKitt = Array.from({ length: validation.IMPORT_LIMITS.backupRecords + 1 }, (_, i) => ({
    id: `kitt-${i}`, role: 'you', text: 'Entry', createdAt: now, sources: [],
  }));
  assert.throws(() => validation.validateBackup(withKitt(tooManyKitt)), /no more than/);
});

test('version 1 and version 2 JSON backups without KITT conversations restore without changing saved chats', async () => {
  await repository.clear();
  const existingKitt = { id: 'saved-kitt-1', role: 'you', text: 'Keep this conversation', createdAt: now, sources: [] };
  await contentRepository.saveEntry(existingKitt);

  const v1 = validation.validateBackup(backup([reference('legacy-v1-ref')]));
  assert.equal(validation.buildBackupPreview(v1, 100).kittEntryCount, 0);
  assert.deepEqual(await repository.importWorkspace(v1), { imported: 1, skipped: 0 });
  assert.deepEqual((await contentRepository.load()).kittEntries, [existingKitt]);

  const v2Raw = JSON.stringify({
    application: 'Aquifer',
    formatVersion: 2,
    exportedAt: now,
    references: [reference('legacy-v2-ref')],
    books: [],
    socials: [],
    preservedImports: [],
    songs: [],
  });
  const v2 = validation.validateBackup(v2Raw);
  assert.equal(validation.buildBackupPreview(v2, v2Raw.length).kittEntryCount, 0);
  assert.deepEqual(await repository.importWorkspace(v2), { imported: 1, skipped: 0 });
  assert.deepEqual((await contentRepository.load()).kittEntries, [existingKitt]);
  await repository.clear();
});
