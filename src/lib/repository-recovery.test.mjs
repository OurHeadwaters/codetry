import 'fake-indexeddb/auto';
import test from 'node:test';
import { after } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { repository } from './repository.ts';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'http://localhost/' });
globalThis.window = dom.window;
dom.window.indexedDB = globalThis.indexedDB;
after(async () => {
  await repository.clear();
  dom.window.close();
});

const materials = [
  {
    kind: 'reference',
    item: {
      id: 'recover-reference',
      title: 'Accepted source',
      content: 'Reviewed source text.',
      tags: ['fieldwork'],
      sourceFilename: 'source.md',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
      material: {
        kind: 'accepted',
        sourceIds: ['book:recover-book'],
        review: { reviewer: 'Ari', reviewedAt: '2026-01-03T00:00:00.000Z', note: 'Accepted.' },
        acceptedText: 'Reviewed source text.',
      },
      reviewHistory: [{ reviewer: 'Sam', reviewedAt: '2025-12-01T00:00:00.000Z', acceptedText: 'Earlier text.' }],
    },
    save: item => repository.saveReference(item),
  },
  {
    kind: 'book',
    item: {
      id: 'recover-book',
      title: 'Draft book',
      description: 'A description.',
      content: 'Draft text.',
      status: 'in-progress',
      createdAt: '2026-01-04T00:00:00.000Z',
      updatedAt: '2026-01-05T00:00:00.000Z',
      sourceWorkId: 'work-1',
      material: { kind: 'interpretation', sourceIds: ['reference:recover-reference'] },
    },
    save: item => repository.saveBook(item),
  },
  {
    kind: 'social',
    item: {
      id: 'recover-social',
      title: 'Draft post',
      platform: 'Newsletter',
      content: 'Post text.',
      status: 'ready',
      sourceId: 'book:recover-book',
      createdAt: '2026-01-06T00:00:00.000Z',
      updatedAt: '2026-01-07T00:00:00.000Z',
      material: { kind: 'proposal', sourceIds: ['book:recover-book'] },
    },
    save: item => repository.saveSocial(item),
  },
];

test('recovery moves and restores references, books, and social drafts without changing their saved details', async () => {
  await repository.clear();
  try {
    for (const { item, save } of materials) await save(item);
    for (const { kind, item } of materials) await repository.moveMaterialToRecovery(kind, item.id);

    const active = await repository.load();
    assert.deepEqual(active.references, []);
    assert.deepEqual(active.books, []);
    assert.deepEqual(active.socials, []);
    const deleted = await repository.loadDeletedMaterials();
    assert.equal(deleted.length, 3);
    for (const { kind, item } of materials) {
      const entry = deleted.find(candidate => candidate.kind === kind);
      assert.equal(entry.originalId, item.id);
      assert.deepEqual(entry.item, item);
      assert.ok(entry.deletedAt);
    }

    for (const entry of deleted) await repository.restoreMaterialFromRecovery(entry.id);
    const restored = await repository.load();
    for (const { kind, item } of materials) {
      const collection = kind === 'reference' ? restored.references : kind === 'book' ? restored.books : restored.socials;
      assert.deepEqual(collection, [item]);
    }
    assert.deepEqual(await repository.loadDeletedMaterials(), []);
  } finally { await repository.clear(); }
});

test('recovery refuses to overwrite a newer record and supports permanent removal', async () => {
  await repository.clear();
  try {
    const original = materials[0].item;
    await repository.saveReference(original);
    await repository.moveMaterialToRecovery('reference', original.id);

    const newer = { ...original, title: 'A newer reference' };
    await repository.saveReference(newer);
    await assert.rejects(
      repository.restoreMaterialFromRecovery('reference:recover-reference'),
      /already exists/,
    );
    assert.deepEqual((await repository.load()).references, [newer]);
    assert.equal((await repository.loadDeletedMaterials()).length, 1);

    await repository.permanentlyDeleteRecoveredMaterial('reference:recover-reference');
    assert.deepEqual(await repository.loadDeletedMaterials(), []);

    await repository.moveMaterialToRecovery('reference', original.id);
    await repository.clear();
    assert.deepEqual(await repository.loadDeletedMaterials(), []);
  } finally { await repository.clear(); }
});
