import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { zipSync, unzipSync } from 'fflate';

globalThis.window=globalThis;
const {createBackupArchive,readBackupArchive,planBackupSelection,groupSongsForBackupSelection,MAX_ARCHIVE_FILE_BYTES}=await import('./backup-archive.ts');
const {repository}=await import('./repository.ts');
const {contentRepository,newSongProject,sortPlaylistSongs}=await import('./content-repository.ts');
const now='2026-11-08T12:00:00.000Z';
const workspace=()=>({
  references:[{id:'archive-reference',title:'Accepted writing',content:'The accepted words',tags:[],sourceFilename:'source.md',createdAt:now,updatedAt:now,
    material:{kind:'accepted',sourceIds:['original-source'],review:{reviewer:'Test reviewer',reviewedAt:now},acceptedText:'The accepted words'},
    reviewHistory:[{reviewer:'Earlier reviewer',reviewedAt:'2026-11-01T12:00:00.000Z',acceptedText:'Earlier words'}]}],
  books:[],socials:[],preservedImports:[],
});
function track(id,size=16){
  const song=newSongProject();
  Object.assign(song,{id,title:id,album:'Archive album',creator:'Archive creator',trackType:'soundbite',archived:true,audioName:`${id}.mp3`});
  song.audio=new Blob([new Uint8Array(size).fill(31)],{type:'audio/mpeg'});
  return song;
}
async function clean(){await repository.clear();await contentRepository.clear();}

test('ZIP backups round-trip mixer placements without embedding source media in the draft',async()=>{
  await clean();
  const mixerDraft={
    instrumentalId:'backup-instrumental',
    soundbiteIds:['backup-soundbite'],
    layerStartSeconds:{'backup-soundbite':31},
    soundbiteVolumes:{'backup-soundbite':0.42},
    instrumentalVolume:0.3,
    soundbiteVolume:0.75,
    archiveSoundbitesAfterMix:false,
    videoClipIds:['video-source-a','video-source-b'],
    videoSequence:[
      {id:'video-segment-a',clipId:'video-source-a',startSeconds:2.5,endSeconds:8},
      {id:'video-segment-b',clipId:'video-source-b',startSeconds:0,endSeconds:0},
    ],
    videoAudioMode:'blend',
    videoSoundtrackId:'song-source',
    videoClipVolume:0.65,
    videoSoundtrackVolume:0.3,
    videoTitle:'Video draft',
  };
  const preview=await readBackupArchive(await createBackupArchive(workspace(),[],mixerDraft));
  assert.deepEqual(preview.data.mixerDraft,mixerDraft);
  assert.equal(preview.decodedSongs.length,0,'the draft only references songs and does not duplicate their media');
  await repository.importWorkspace(preview.data,preview.decodedSongs);
  assert.deepEqual(await contentRepository.loadMixerDraft(),mixerDraft);
  await clean();
});

test('ZIP backups preserve KITT conversations and their source citations across devices',async()=>{
  await clean();
  const entry={
    id:'kitt-offline-message',
    role:'kitt',
    text:'The cited source says this; the interpretation remains separate.',
    createdAt:now,
    sources:[{
      kind:'reference',
      id:'source-ground',
      title:'RealityCore source',
      excerpt:'The authored update rule.',
      rootId:'realitycore-update',
      rootVersion:'1',
      sourceCitation:'docs/realitycore.md#the-one-rule',
      localStatus:'unresolved',
    }],
  };
  const archive=await createBackupArchive(workspace(),[],undefined,()=>{},[entry]);
  const preview=await readBackupArchive(archive);
  assert.deepEqual(preview.data.kittEntries,[entry]);
  assert.equal(preview.summary.kittEntryCount,1);
  assert.deepEqual(await repository.importWorkspace(preview.data,preview.decodedSongs),{imported:2,skipped:0});
  assert.deepEqual((await contentRepository.load()).kittEntries,[entry]);
  assert.deepEqual(await repository.importWorkspace(preview.data,preview.decodedSongs),{imported:0,skipped:2});
  await clean();
});

test('a KITT ID conflict rejects a restore without importing its other records',async()=>{
  await clean();
  const entry={id:'kitt-conflict',role:'you',text:'Backup version',createdAt:now,sources:[]};
  const preview=await readBackupArchive(await createBackupArchive(workspace(),[track('not-partially-restored')],undefined,()=>{},[entry]));
  await contentRepository.saveEntry({...entry,text:'Current local version'});
  await assert.rejects(repository.importWorkspace(preview.data,preview.decodedSongs),/KITT entry ID.*conflicts/);
  assert.equal((await repository.load()).references.length,0);
  assert.equal((await contentRepository.load()).songs.length,0);
  assert.equal((await contentRepository.load()).kittEntries[0].text,'Current local version');
  await clean();
});

test('older version-one ZIP archives remain readable without KITT history',async()=>{
  await clean();
  const existingKitt={id:'keep-local-kitt',role:'you',text:'Existing local thought',createdAt:now,sources:[]};
  await contentRepository.saveEntry(existingKitt);
  const entries=unzipSync(new Uint8Array(await (await createBackupArchive(workspace(),[track('legacy-archive')])).arrayBuffer()));
  const manifest=JSON.parse(new TextDecoder().decode(entries['manifest.json']));
  manifest.archiveVersion=1;
  manifest.backup.formatVersion=2;
  delete manifest.backup.kittEntries;
  const manifestBytes=new TextEncoder().encode(JSON.stringify(manifest));
  entries['manifest.json']=manifestBytes;
  entries['manifest.sha256']=new TextEncoder().encode(createHash('sha256').update(manifestBytes).digest('hex'));
  const legacy=new Blob([zipSync(entries,{level:0})],{type:'application/zip'});
  const preview=await readBackupArchive(legacy);
  assert.equal(preview.summary.kittEntryCount,0);
  assert.equal(preview.decodedSongs.length,1);
  assert.deepEqual(await repository.importWorkspace(preview.data,preview.decodedSongs),{imported:2,skipped:0});
  assert.deepEqual((await contentRepository.load()).kittEntries,[existingKitt],'restoring a legacy ZIP leaves existing KITT history untouched');
  await clean();
});

test('mixed KITT archive restores skip identical entries regardless of key order and reject changed citations',async()=>{
  await clean();
  const shared={
    id:'kitt-shared',
    role:'kitt',
    text:'Cited local source.',
    createdAt:now,
    sources:[{kind:'reference',id:'archive-reference',title:'Accepted writing',excerpt:'The accepted words',rootId:'root-1',rootVersion:'1',localStatus:'accepted'}],
  };
  const added={id:'kitt-added',role:'you',text:'Follow-up question',createdAt:'2026-11-08T12:05:00.000Z',sources:[]};
  // Save the identical entry with properties in a different order than exported JSON.
  await contentRepository.saveEntry({
    sources:[{localStatus:'accepted',rootVersion:'1',rootId:'root-1',excerpt:'The accepted words',title:'Accepted writing',id:'archive-reference',kind:'reference'}],
    createdAt:now,
    text:'Cited local source.',
    role:'kitt',
    id:'kitt-shared',
  });
  const preview=await readBackupArchive(await createBackupArchive(workspace(),[],undefined,()=>{},[shared,added]));
  assert.equal(preview.summary.kittEntryCount,2);
  assert.deepEqual(await repository.importWorkspace(preview.data,preview.decodedSongs),{imported:2,skipped:1});
  assert.deepEqual((await contentRepository.load()).kittEntries.map(entry=>entry.id),['kitt-shared','kitt-added']);

  const changedCitation={
    ...shared,
    sources:[{kind:'reference',id:'different-source',title:'Other writing',excerpt:'Changed excerpt'}],
  };
  const conflicting=await readBackupArchive(await createBackupArchive(
    {references:[{...workspace().references[0],id:'new-ref-blocked'}],books:[],socials:[],preservedImports:[]},
    [track('blocked-song')],
    undefined,
    ()=>{},
    [changedCitation],
  ));
  await assert.rejects(repository.importWorkspace(conflicting.data,conflicting.decodedSongs),/KITT entry ID.*conflicts/);
  assert.equal((await repository.load()).references.some(ref=>ref.id==='new-ref-blocked'),false);
  assert.equal((await contentRepository.load()).songs.length,0);
  assert.equal((await contentRepository.load()).kittEntries.length,2);
  await clean();
});

test('writing or song conflicts and storage failures roll back incoming KITT conversations cleanly',async()=>{
  await clean();
  const savedKitt={id:'kitt-saved',role:'you',text:'Saved thought',createdAt:now,sources:[]};
  const savedSong=track('song-saved');
  const savedRef={...workspace().references[0],id:'ref-saved',title:'Original reference'};
  await Promise.all([
    repository.saveReference(savedRef),
    contentRepository.saveSong(savedSong),
    contentRepository.saveEntry(savedKitt),
  ]);

  const incomingKitt={id:'kitt-incoming',role:'kitt',text:'Incoming answer',createdAt:'2026-11-08T12:10:00.000Z',sources:[{kind:'reference',id:'ref-saved',title:'Original reference',excerpt:'The accepted words'}]};

  // 1. Conflicting writing record rolls back incoming KITT entries and songs.
  const textConflict=await readBackupArchive(await createBackupArchive(
    {references:[{...savedRef,title:'Conflicting reference'}],books:[],socials:[],preservedImports:[]},
    [track('song-rolled-back')],
    undefined,
    ()=>{},
    [incomingKitt],
  ));
  await assert.rejects(repository.importWorkspace(textConflict.data,textConflict.decodedSongs),/conflicts/);
  assert.deepEqual((await contentRepository.load()).kittEntries,[savedKitt]);
  assert.deepEqual((await contentRepository.load()).songs.map(song=>song.id),['song-saved']);

  // 2. Conflicting song rolls back incoming KITT entries.
  const songConflict=await readBackupArchive(await createBackupArchive(
    {references:[{...savedRef,id:'ref-never-added'}],books:[],socials:[],preservedImports:[]},
    [{...track('song-saved'),title:'Conflicting song'}],
    undefined,
    ()=>{},
    [incomingKitt],
  ));
  await assert.rejects(repository.importWorkspace(songConflict.data,songConflict.decodedSongs),/conflicts/);
  assert.deepEqual((await contentRepository.load()).kittEntries,[savedKitt]);
  assert.deepEqual((await repository.load()).references.map(ref=>ref.id),['ref-saved']);

  // 3. Text quota failure rolls back both incoming songs and incoming KITT entries.
  const validArchive=await readBackupArchive(await createBackupArchive(
    {references:[{...savedRef,id:'ref-quota-test'}],books:[],socials:[],preservedImports:[]},
    [track('song-quota-test')],
    undefined,
    ()=>{},
    [incomingKitt],
  ));
  const quotaError=new DOMException('Simulated quota failure','QuotaExceededError');
  const originalAdd=IDBObjectStore.prototype.add;
  IDBObjectStore.prototype.add=function(...args){
    if(this.name==='references')throw quotaError;
    return originalAdd.apply(this,args);
  };
  try{
    await assert.rejects(repository.importWorkspace(validArchive.data,validArchive.decodedSongs),error=>error===quotaError);
  }finally{
    IDBObjectStore.prototype.add=originalAdd;
  }
  assert.deepEqual((await contentRepository.load()).kittEntries,[savedKitt]);
  assert.deepEqual((await contentRepository.load()).songs.map(song=>song.id),['song-saved']);
  assert.deepEqual((await repository.load()).references.map(ref=>ref.id),['ref-saved']);

  // 4. Song quota failure rolls back incoming KITT entries.
  IDBObjectStore.prototype.add=function(...args){
    if(this.name==='songs')throw quotaError;
    return originalAdd.apply(this,args);
  };
  try{
    await assert.rejects(repository.importWorkspace(validArchive.data,validArchive.decodedSongs),error=>error===quotaError);
  }finally{
    IDBObjectStore.prototype.add=originalAdd;
  }
  assert.deepEqual((await contentRepository.load()).kittEntries,[savedKitt]);
  assert.deepEqual((await contentRepository.load()).songs.map(song=>song.id),['song-saved']);
  assert.deepEqual((await repository.load()).references.map(ref=>ref.id),['ref-saved']);

  // 5. KITT quota failure leaves existing KITT entries, songs, and writing untouched.
  IDBObjectStore.prototype.add=function(...args){
    if(this.name==='kittEntries')throw quotaError;
    return originalAdd.apply(this,args);
  };
  try{
    await assert.rejects(repository.importWorkspace(validArchive.data,validArchive.decodedSongs),error=>error===quotaError);
  }finally{
    IDBObjectStore.prototype.add=originalAdd;
  }
  assert.deepEqual((await contentRepository.load()).kittEntries,[savedKitt]);
  assert.deepEqual((await contentRepository.load()).songs.map(song=>song.id),['song-saved']);
  assert.deepEqual((await repository.load()).references.map(ref=>ref.id),['ref-saved']);
  await clean();
});

test('malformed KITT conversation payloads inside ZIP archives are rejected before restore',async()=>{
  await clean();
  const baseEntries=unzipSync(new Uint8Array(await (await createBackupArchive(workspace(),[])).arrayBuffer()));
  const repack=(mutate)=>{
    const manifest=JSON.parse(new TextDecoder().decode(baseEntries['manifest.json']));
    mutate(manifest);
    const manifestBytes=new TextEncoder().encode(JSON.stringify(manifest));
    const next={
      ...baseEntries,
      'manifest.json':manifestBytes,
      'manifest.sha256':new TextEncoder().encode(createHash('sha256').update(manifestBytes).digest('hex')),
    };
    return new Blob([zipSync(next,{level:0})],{type:'application/zip'});
  };
  await assert.rejects(readBackupArchive(repack(m=>{m.backup.kittEntries=[{id:'bad-role',role:'assistant',text:'Hi',createdAt:now,sources:[]}];})),/unsupported role/);
  await assert.rejects(readBackupArchive(repack(m=>{m.backup.kittEntries=[{id:'bad-date',role:'you',text:'Hi',createdAt:'not-a-date',sources:[]}];})),/valid date/);
  await assert.rejects(readBackupArchive(repack(m=>{m.backup.kittEntries=[{id:'bad-source',role:'kitt',text:'Hi',createdAt:now,sources:[{kind:'external',id:'s1',title:'T',excerpt:'E'}]}];})),/unsupported type/);
  await assert.rejects(readBackupArchive(repack(m=>{delete m.backup.kittEntries;})),/missing a valid “kittEntries” collection/);
  assert.equal((await repository.load()).references.length,0);
  assert.equal((await contentRepository.load()).kittEntries.length,0);
  await clean();
});

test('archive over 50 MiB round-trips media, provenance, reviews, and archive/playlist flags',async()=>{
  await clean();
  const first=track('archive-source',26*1024*1024);
  const second=track('archive-mix',26*1024*1024);
  Object.assign(second,{trackType:'authored-song',archived:false,inPlaylist:true,published:true,mixLayerBaseId:first.id,mixLayerBaseTitle:first.title,mixLayerSourceIds:[first.id],mixLayerSourceTitles:[first.title],mixLayerStartSeconds:[12],mixLayerVolumes:[0.37],videoMixSourceIds:['archive-video-a','archive-video-b'],videoMixSourceTitles:['Archive Video A','Archive Video B'],videoMixAudioMode:'blend',videoMixSoundtrackSourceId:first.id,videoMixClipVolume:0.72,videoMixSoundtrackVolume:0.28});
  const input=workspace();
  const archive=await createBackupArchive(input,[first,second]);
  assert.ok(archive.size>50*1024*1024,'the old combined media cap is not used');
  assert.equal(first.archived,true,'export does not change originals');
  const preview=await readBackupArchive(archive);
  assert.equal(preview.summary.mediaBytes,52*1024*1024);
  assert.equal(preview.summary.acceptedDecisionCount,1);
  assert.equal(preview.summary.priorReviewHistoryCount,1);
  assert.equal(preview.decodedSongs[0].audio.size,first.audio.size);
  assert.deepEqual(preview.decodedSongs[1].mixLayerStartSeconds,[12]);
  assert.deepEqual(preview.decodedSongs[1].mixLayerVolumes,[0.37]);
  assert.deepEqual(preview.decodedSongs[1].videoMixSourceIds,['archive-video-a','archive-video-b']);
  assert.deepEqual(preview.decodedSongs[1].videoMixSourceTitles,['Archive Video A','Archive Video B']);
  assert.equal(preview.decodedSongs[1].videoMixAudioMode,'blend');
  assert.equal(preview.decodedSongs[1].videoMixSoundtrackSourceId,first.id);
  assert.equal(preview.decodedSongs[1].videoMixClipVolume,0.72);
  assert.equal(preview.decodedSongs[1].videoMixSoundtrackVolume,0.28);
  assert.equal(preview.data.songs.length,0,'base64 validation placeholders never become restored media');
  assert.deepEqual(await repository.importWorkspace(preview.data,preview.decodedSongs),{imported:3,skipped:0});
  const loaded=(await contentRepository.load()).songs;
  assert.equal(loaded.find(song=>song.id===first.id).archived,true);
  assert.equal(loaded.find(song=>song.id===second.id).inPlaylist,true);
  assert.equal(loaded.find(song=>song.id===second.id).published,true);
  assert.equal(loaded.find(song=>song.id===second.id).album,'Archive album');
  assert.deepEqual((await repository.load()).references,input.references);
  assert.deepEqual(await repository.importWorkspace(preview.data,preview.decodedSongs),{imported:0,skipped:3});
  assert.deepEqual((await repository.load()).references,input.references,'repeated restores do not rewrite accepted decisions');
  await clean();
});

test('ZIP backup restore preserves the selected playlist order',async()=>{
  await clean();
  const createdFirst=track('playlist-created-first',16);
  const selectedFirst=track('playlist-selected-first',16);
  Object.assign(createdFirst,{createdAt:'2026-01-01T00:00:00.000Z',inPlaylist:true,playlistOrder:1});
  Object.assign(selectedFirst,{createdAt:'2026-01-02T00:00:00.000Z',inPlaylist:true,playlistOrder:0});
  const preview=await readBackupArchive(await createBackupArchive(workspace(),[createdFirst,selectedFirst]));

  assert.deepEqual(
    sortPlaylistSongs(preview.decodedSongs).map(song=>song.id),
    [selectedFirst.id,createdFirst.id],
    'the archive contains the user-selected order rather than creation order',
  );
  await repository.importWorkspace(preview.data,preview.decodedSongs);
  assert.deepEqual(
    sortPlaylistSongs((await contentRepository.load()).songs).map(song=>song.id),
    [selectedFirst.id,createdFirst.id],
    'the restored library keeps the selected playlist order',
  );
  await clean();
});

test('ZIP restore skips an identical playlist track without changing the merged order',async()=>{
  await clean();
  const localFirst=track('playlist-local-first',16);
  const localSecond=track('playlist-local-second',16);
  Object.assign(localFirst,{createdAt:'2026-01-03T00:00:00.000Z',inPlaylist:true,playlistOrder:0});
  Object.assign(localSecond,{createdAt:'2026-01-04T00:00:00.000Z',inPlaylist:true,playlistOrder:2});
  await contentRepository.saveSongs([localFirst,localSecond]);

  const restoredFirst=track('playlist-restored-first',16);
  const restoredSecond=track('playlist-restored-second',16);
  Object.assign(restoredFirst,{createdAt:'2026-01-01T00:00:00.000Z',inPlaylist:true,playlistOrder:0});
  Object.assign(restoredSecond,{createdAt:'2026-01-02T00:00:00.000Z',inPlaylist:true,playlistOrder:2});
  const localFirstBeforeRestore=(await contentRepository.load()).songs.find(song=>song.id===localFirst.id);
  const preview=await readBackupArchive(await createBackupArchive(workspace(),[restoredFirst,localFirstBeforeRestore,restoredSecond]));

  assert.deepEqual(
    await repository.importWorkspace(preview.data,preview.decodedSongs),
    {imported:3,skipped:1},
    'the identical local track is skipped while new tracks are added',
  );
  const savedSongs=(await contentRepository.load()).songs;
  const savedLocalFirst=savedSongs.find(song=>song.id===localFirst.id);
  assert.equal(savedLocalFirst?.title,localFirstBeforeRestore?.title,'the skipped track keeps its saved metadata');
  assert.equal(await savedLocalFirst?.audio?.text(),await localFirstBeforeRestore?.audio?.text(),'the skipped track keeps its saved audio');
  const playlist=sortPlaylistSongs(savedSongs);
  assert.deepEqual(
    playlist.map(song=>song.id),
    [restoredFirst.id,localFirst.id,restoredSecond.id,localSecond.id],
    'tracks with overlapping saved positions use a deterministic tie-break while retaining saved-position order',
  );
  assert.deepEqual(
    playlist.filter(song=>song.id.startsWith('playlist-local-')).map(song=>song.id),
    [localFirst.id,localSecond.id],
    'restoring the archive does not reverse or otherwise change the local tracks’ relative order',
  );
  assert.deepEqual(
    playlist.filter(song=>song.id.startsWith('playlist-restored-')).map(song=>song.id),
    [restoredFirst.id,restoredSecond.id],
    'the restored tracks keep the ordering recorded in the backup',
  );
  await clean();
});

test('archive retains every media slot and original media filename',async()=>{
  const song=track('all-slots');
  for(const [slot,type,extension] of [['cover','image/jpeg','jpg'],['video','video/mp4','mp4'],['sourceAudio','audio/mpeg','mp3'],['mixedAudio','audio/mpeg','mp3']]){
    song[slot]=new Blob([`${slot} original bytes`],{type});
    song[`${slot}Name`]=`${slot} original.${extension}`;
  }
  const preview=await readBackupArchive(await createBackupArchive(workspace(),[song]));
  for(const slot of ['audio','cover','video','sourceAudio','mixedAudio']){
    assert.equal(await preview.decodedSongs[0][slot].text(),await song[slot].text());
    assert.equal(preview.decodedSongs[0][`${slot}Name`],song[`${slot}Name`]);
  }
  assert.equal(preview.summary.songs[0].mediaFiles.length,5);
});

test('corrupt, missing, truncated, and unexpected archive contents are rejected before restore',async()=>{
  await clean();
  const archive=await createBackupArchive(workspace(),[track('integrity')]);
  const entries=unzipSync(new Uint8Array(await archive.arrayBuffer()));
  const mediaName=Object.keys(entries).find(name=>name.startsWith('media/'));
  const changed={...entries,[mediaName]:new Uint8Array(entries[mediaName])};
  changed[mediaName][0]^=1;
  await assert.rejects(readBackupArchive(new Blob([zipSync(changed,{level:0})])),/integrity check failed/);
  const missing={...entries};delete missing[mediaName];
  await assert.rejects(readBackupArchive(new Blob([zipSync(missing,{level:0})])),/missing a media file/);
  const badManifest={...entries,'manifest.json':new TextEncoder().encode(new TextDecoder().decode(entries['manifest.json']).replace('Accepted writing','Altered writing'))};
  await assert.rejects(readBackupArchive(new Blob([zipSync(badManifest,{level:0})])),/metadata integrity check failed/);
  await assert.rejects(readBackupArchive(new Blob([zipSync({...entries,'../unexpected.mp3':new Uint8Array([1])},{level:0})])),/unexpected file path/);
  await assert.rejects(readBackupArchive(archive.slice(0,archive.size-1)),/incomplete/);
  assert.equal((await repository.load()).references.length,0);
  assert.equal((await contentRepository.load()).songs.length,0);
  await clean();
});

test('archive song conflicts leave existing media and writing untouched',async()=>{
  await clean();
  const incoming=track('conflicting-song');
  const preview=await readBackupArchive(await createBackupArchive(workspace(),[incoming]));
  const original={...incoming,title:'Keep this original',audio:new Blob(['original audio'],{type:'audio/mpeg'})};
  await contentRepository.saveSong(original);
  await assert.rejects(repository.importWorkspace(preview.data,preview.decodedSongs),/conflicts/);
  assert.equal((await repository.load()).references.length,0);
  assert.equal(await (await contentRepository.load()).songs[0].audio.text(),'original audio');
  await clean();
});

test('archive export rejects an unsupported oversized individual file without dropping it',async()=>{
  const song=track('oversized');
  Object.defineProperty(song.audio,'size',{value:MAX_ARCHIVE_FILE_BYTES+1});
  await assert.rejects(createBackupArchive(workspace(),[song]),/256 MiB/);
});

test('selected-media backup round-trips selected tracks, provenance originals, and reviews while leaving excluded tracks untouched',async()=>{
  await clean();
  const archivedOriginal=track('archived-original',32);
  Object.assign(archivedOriginal,{title:'Original Soundbite',album:'Field Sessions',archived:true});
  const derivedMix=track('derived-mix',48);
  Object.assign(derivedMix,{
    title:'Finished Mix',
    album:'Desert Album',
    archived:false,
    mixLayerBaseId:archivedOriginal.id,
    mixLayerBaseTitle:archivedOriginal.title,
    mixLayerSourceIds:[archivedOriginal.id],
    mixLayerSourceTitles:[archivedOriginal.title],
    mixLayerStartSeconds:[4],
    mixLayerVolumes:[0.8],
  });
  const excludedTrack=track('excluded-track',64);
  Object.assign(excludedTrack,{title:'Large Excluded Track',album:'Other Album',archived:false});
  const allSongs=[archivedOriginal,derivedMix,excludedTrack];
  await contentRepository.saveSongs(allSongs);

  const groups=groupSongsForBackupSelection(allSongs);
  assert.deepEqual(groups.map(group=>group.label),['Desert Album','Other Album','Archived tracks']);

  const withoutOriginals=planBackupSelection(allSongs,'selected-media',new Set([derivedMix.id]),false);
  assert.equal(withoutOriginals.includedSongs.length,1);
  assert.equal(withoutOriginals.excludedSongs.length,2);
  assert.equal(withoutOriginals.estimatedMediaBytes,48);
  assert.equal(withoutOriginals.excludedMediaBytes,96);
  assert.deepEqual(withoutOriginals.unselectedReferencedOriginals.map(song=>song.id),[archivedOriginal.id]);

  const withOriginals=planBackupSelection(allSongs,'selected-media',new Set([derivedMix.id]),true);
  assert.equal(withOriginals.includedSongs.length,2);
  assert.equal(withOriginals.excludedSongs.length,1);
  assert.equal(withOriginals.estimatedMediaBytes,80);
  assert.equal(withOriginals.excludedMediaBytes,64);
  assert.deepEqual(withOriginals.includedReferencedOriginals.map(song=>song.id),[archivedOriginal.id]);
  assert.equal(withOriginals.mediaSelection?.scope,'selected-media');
  assert.equal(withOriginals.mediaSelection?.includedTrackCount,2);
  assert.equal(withOriginals.mediaSelection?.excludedTrackCount,1);
  assert.equal(withOriginals.mediaSelection?.totalLibraryTrackCount,3);

  const input=workspace();
  const archive=await createBackupArchive(input,withOriginals.includedSongs,undefined,()=>{},[],{mediaSelection:withOriginals.mediaSelection});
  const preview=await readBackupArchive(archive);
  assert.equal(preview.summary.mediaSelection?.scope,'selected-media');
  assert.equal(preview.summary.mediaSelection?.includedTrackCount,2);
  assert.equal(preview.summary.mediaSelection?.excludedTrackCount,1);
  assert.equal(preview.summary.mediaSelection?.totalLibraryTrackCount,3);
  assert.deepEqual(preview.decodedSongs.map(song=>song.id).sort(),[archivedOriginal.id,derivedMix.id]);
  assert.equal(preview.summary.acceptedDecisionCount,1);
  assert.equal(preview.summary.priorReviewHistoryCount,1);

  // Restoring onto a workspace that already contains the excluded track leaves the excluded track unchanged.
  await contentRepository.clear();
  await contentRepository.saveSong(excludedTrack);
  const restored=await repository.importWorkspace(preview.data,preview.decodedSongs);
  assert.deepEqual(restored,{imported:3,skipped:0});
  const afterSongs=(await contentRepository.load()).songs;
  assert.equal(afterSongs.length,3);
  const untouched=afterSongs.find(song=>song.id===excludedTrack.id);
  assert.equal(untouched?.title,'Large Excluded Track');
  assert.equal(untouched?.audio?.size,64);
  assert.equal(afterSongs.find(song=>song.id===archivedOriginal.id)?.archived,true);
  assert.deepEqual((await repository.load()).references,input.references);

  // Full-library plan remains the default with no selected-media label.
  const fullPlan=planBackupSelection(allSongs,'full',new Set([derivedMix.id]),false);
  assert.equal(fullPlan.includedSongs.length,3);
  assert.equal(fullPlan.excludedSongs.length,0);
  assert.equal(fullPlan.mediaSelection,undefined);
  const fullPreview=await readBackupArchive(await createBackupArchive(input,fullPlan.includedSongs));
  assert.equal(fullPreview.summary.mediaSelection,undefined);
  assert.equal(fullPreview.decodedSongs.length,3);
  await clean();
});

test('inconsistent selected-media manifest metadata is rejected before restore',async()=>{
  await clean();
  const first=track('sel-one',16);
  const second=track('sel-two',16);
  const plan=planBackupSelection([first,second],'selected-media',new Set([first.id]),false);
  const archive=await createBackupArchive(workspace(),plan.includedSongs,undefined,()=>{},[],{mediaSelection:plan.mediaSelection});
  const entries=unzipSync(new Uint8Array(await archive.arrayBuffer()));
  const manifest=JSON.parse(new TextDecoder().decode(entries['manifest.json']));
  manifest.mediaSelection.includedTrackCount=2;
  const manifestBytes=new TextEncoder().encode(JSON.stringify(manifest));
  entries['manifest.json']=manifestBytes;
  entries['manifest.sha256']=new TextEncoder().encode(createHash('sha256').update(manifestBytes).digest('hex'));
  await assert.rejects(readBackupArchive(new Blob([zipSync(entries,{level:0})])),/media selection count/);
  await clean();
});
