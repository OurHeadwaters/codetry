import assert from 'node:assert/strict';
import test from 'node:test';

const { buildLayerMixFilter, resolveSoundbiteTrim } = await import('./layer-mix-plan.ts');

test('resolved trim boundaries clamp to one valid section for preview and export',()=>{
  assert.deepEqual(resolveSoundbiteTrim(30,2.5,20.5),{start:2.5,end:20.5});
  assert.deepEqual(resolveSoundbiteTrim(30,29.95,20),{start:19.9,end:20});
  assert.deepEqual(resolveSoundbiteTrim(30,-2,0),{start:0,end:30});
  assert.deepEqual(resolveSoundbiteTrim(0,2,3),{start:0,end:0});
  assert.deepEqual(resolveSoundbiteTrim(30,Number.NaN,Number.NaN),{start:0,end:30});
});

test('layer mix filter applies independent start offsets before summing tracks', () => {
  const filter = buildLayerMixFilter({
    soundbiteCount: 3,
    instrumentalVolume: 0.45,
    soundbiteVolume: 0.8,
    soundbiteVolumes: [0.2, 0.6, 1],
    soundbiteStartSeconds: [0, 12.25, 91],
  });

  assert.match(filter, /\[1:a\]asetpts=PTS-STARTPTS,volume=0\.2\[clip0\]/);
  assert.match(filter, /\[2:a\]asetpts=PTS-STARTPTS,adelay=12250\|12250,volume=0\.6\[clip1\]/);
  assert.match(filter, /\[3:a\]asetpts=PTS-STARTPTS,adelay=91000\|91000,volume=1\[clip2\]/);
  assert.match(filter, /\[bed\]\[clip0\]\[clip1\]\[clip2\]amix=inputs=4:duration=longest/);
});

test('layer mix filter trims each soundbite before placing it over the instrumental',()=>{
  const filter=buildLayerMixFilter({
    soundbiteCount:2,
    instrumentalVolume:0.45,
    soundbiteVolume:0.8,
    soundbiteStartSeconds:[9,0],
    soundbiteTrimStartSeconds:[2.5,4],
    soundbiteTrimEndSeconds:[7.25,0],
  });
  assert.match(filter,/\[1:a\]atrim=start=2\.5:end=7\.25,asetpts=PTS-STARTPTS,adelay=9000\|9000,volume=0\.8\[clip0\]/);
  assert.match(filter,/\[2:a\]atrim=start=4,asetpts=PTS-STARTPTS,volume=0\.8\[clip1\]/);
});

test('layer mix filter rejects misaligned or reversed soundbite trims',()=>{
  assert.throws(
    ()=>buildLayerMixFilter({soundbiteCount:2,instrumentalVolume:0.5,soundbiteVolume:0.8,soundbiteTrimStartSeconds:[1]}),
    /match the selected soundbites/,
  );
  assert.throws(
    ()=>buildLayerMixFilter({soundbiteCount:1,instrumentalVolume:0.5,soundbiteVolume:0.8,soundbiteTrimStartSeconds:[5],soundbiteTrimEndSeconds:[5]}),
    /later than their trim-in/,
  );
  assert.throws(
    ()=>buildLayerMixFilter({soundbiteCount:1,instrumentalVolume:0.5,soundbiteVolume:0.8,soundbiteTrimEndSeconds:[Number.NaN]}),
    /nonnegative numbers/,
  );
});

test('layer mix filter rejects negative and non-finite soundbite offsets', () => {
  assert.throws(
    () => buildLayerMixFilter({ soundbiteCount: 1, instrumentalVolume: 0.5, soundbiteVolume: 0.8, soundbiteStartSeconds: [-1] }),
    /nonnegative/,
  );
  assert.throws(
    () => buildLayerMixFilter({ soundbiteCount: 1, instrumentalVolume: 0.5, soundbiteVolume: 0.8, soundbiteStartSeconds: [Number.NaN] }),
    /nonnegative/,
  );
});

test('layer mix filter rejects invalid or misaligned per-soundbite levels', () => {
  assert.throws(
    () => buildLayerMixFilter({ soundbiteCount: 2, instrumentalVolume: 0.5, soundbiteVolume: 0.8, soundbiteVolumes: [0.6] }),
    /match the selected soundbites/,
  );
  assert.throws(
    () => buildLayerMixFilter({ soundbiteCount: 1, instrumentalVolume: 0.5, soundbiteVolume: 0.8, soundbiteVolumes: [1.1] }),
    /between 0 and 1/,
  );
});
