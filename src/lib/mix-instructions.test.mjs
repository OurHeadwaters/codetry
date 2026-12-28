import assert from 'node:assert/strict';
import { test } from 'node:test';

const { resolveMixInstruction } = await import('./mix-instructions.ts');
const main = { id: 'main', title: 'Mermaid Engine (4)' };
const background = { id: 'background', title: 'Universe is a big fan' };

test('resolves named main and background tracks from a conversational mix request', () => {
  const plan = resolveMixInstruction(
    'Start both at the same time, the "universe is a big fan" track is background to the "mermaid engine" whch will cut out halfway through.',
    [main, background],
  );

  assert.equal(plan.main.id, 'main');
  assert.equal(plan.background.id, 'background');
  assert.equal(plan.cutTrack, 'main');
  assert.equal(plan.cutMode, 'halfway');
});

test('requires exactly two uploaded track titles', () => {
  assert.throws(
    () => resolveMixInstruction('Mix these and cut halfway through', [main, background]),
    /Name exactly two uploaded tracks/,
  );
});

test('requires an explicit background relationship', () => {
  assert.throws(
    () => resolveMixInstruction('Start Mermaid Engine and Universe is a Big Fan together, then cut Mermaid Engine halfway.', [main, background]),
    /which named track is the background/,
  );
});

test('resolves the background as the track that cuts out', () => {
  const plan = resolveMixInstruction(
    'Universe is a big fan is background to Mermaid Engine, then Universe cuts out halfway while Mermaid Engine continues.',
    [main, background],
  );

  assert.equal(plan.cutTrack, 'background');
  assert.equal(plan.cutMode, 'halfway');
});

test('resolves a background that finishes naturally while the main continues', () => {
  const plan = resolveMixInstruction(
    'Start both at the same time. Universe is a big fan is background to Mermaid Engine. Let Universe finish at 1:31 while Mermaid Engine continues.',
    [main, background],
  );

  assert.equal(plan.cutTrack, 'background');
  assert.equal(plan.cutMode, 'natural_end');
});
