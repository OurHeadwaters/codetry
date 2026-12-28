import { Unzip, Zip, ZipPassThrough } from 'fflate';
import { createBackup, type WorkspaceData } from './repository.ts';
import { buildBackupPreview, IMPORT_LIMITS, validateBackup, type BackupMediaSelection, type BackupPreview } from './import-validation.ts';
import { findReferencedOriginalSongs, getSongMediaSizes, type KittEntry, type MixerDraft, type SongProject } from './content-repository.ts';

export const ARCHIVE_VERSION=2;
export const MAX_ARCHIVE_BYTES=2*1024*1024*1024;
export const MAX_ARCHIVE_FILE_BYTES=256*1024*1024;
const SLOTS=['audio','cover','video','sourceAudio','mixedAudio'] as const;
type Slot=typeof SLOTS[number];
type MediaRef={path:string;name:string;type:string;bytes:number;sha256:string};
type ArchiveSong={record:Omit<SongProject,Slot>;media:Record<Slot,MediaRef|null>};
type Manifest={application:'Aquifer archive';archiveVersion:2;backup:ReturnType<typeof createBackup>;songs:ArchiveSong[];mediaSelection?:BackupMediaSelection};
export type ArchivePreview={data:ReturnType<typeof validateBackup>;decodedSongs:SongProject[];summary:BackupPreview};
export type BackupScopeMode='full'|'selected-media';
export type BackupSelectionGroup={key:string;label:string;archived:boolean;songs:SongProject[];totalBytes:number};
export type BackupSelectionPlan={
  mode:BackupScopeMode;
  includedSongs:SongProject[];
  excludedSongs:SongProject[];
  referencedOriginals:SongProject[];
  includedReferencedOriginals:SongProject[];
  unselectedReferencedOriginals:SongProject[];
  estimatedMediaBytes:number;
  excludedMediaBytes:number;
  oversizedFileSongs:Array<{song:SongProject;filename:string;bytes:number}>;
  exceedsArchiveLimit:boolean;
  mediaSelection?:BackupMediaSelection;
};
export type CreateBackupArchiveOptions={mediaSelection?:BackupMediaSelection};
const CHUNK=1024*1024;
const encoder=new TextEncoder();
const object=(value:unknown):value is Record<string,unknown>=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const safeName=(name:string)=>name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,120)||'media';
function assert(condition:unknown,message:string):asserts condition{if(!condition)throw new Error(message);}

function validateMediaSelection(value:unknown,includedSongsLength:number):BackupMediaSelection{
  assert(object(value),'The archive contains invalid media selection metadata.');
  assert(value.scope==='selected-media','The archive contains an unsupported backup scope.');
  for(const key of ['includedTrackCount','excludedTrackCount','totalLibraryTrackCount'] as const){
    const count=value[key];
    assert(typeof count==='number'&&Number.isSafeInteger(count)&&count>=0,`The archive contains an invalid ${key} value.`);
  }
  const includedTrackCount=value.includedTrackCount as number;
  const excludedTrackCount=value.excludedTrackCount as number;
  const totalLibraryTrackCount=value.totalLibraryTrackCount as number;
  assert(includedTrackCount===includedSongsLength,'The archive media selection count does not match its included songs.');
  assert(includedTrackCount+excludedTrackCount===totalLibraryTrackCount,'The archive media selection totals are inconsistent.');
  let selectedAlbums:string[]|undefined;
  if(value.selectedAlbums!==undefined){
    assert(Array.isArray(value.selectedAlbums)&&value.selectedAlbums.length<=IMPORT_LIMITS.backupRecords,'The archive selected albums list is invalid.');
    selectedAlbums=[];
    for(const album of value.selectedAlbums){
      assert(typeof album==='string'&&album.length>0&&album.length<=IMPORT_LIMITS.titleLength,'The archive contains an invalid selected album name.');
      selectedAlbums.push(album);
    }
  }
  return {
    scope:'selected-media',
    includedTrackCount,
    excludedTrackCount,
    totalLibraryTrackCount,
    ...(selectedAlbums?{selectedAlbums}:{}),
  };
}

export function groupSongsForBackupSelection(songs:SongProject[]):BackupSelectionGroup[]{
  const activeByKey=new Map<string,{label:string;songs:SongProject[]}>();
  const archivedSongs:SongProject[]=[];
  for(const song of songs){
    if(song.archived){archivedSongs.push(song);continue;}
    const albumName=song.album?.trim()||'';
    const key=albumName?`album:${albumName.toLocaleLowerCase()}`:'unfiled';
    const existing=activeByKey.get(key);
    if(existing)existing.songs.push(song);
    else activeByKey.set(key,{label:albumName||'Unfiled',songs:[song]});
  }
  const groups:BackupSelectionGroup[]=[...activeByKey.entries()]
    .sort(([leftKey,left],[rightKey,right])=>{
      if(leftKey==='unfiled')return 1;
      if(rightKey==='unfiled')return -1;
      return left.label.localeCompare(right.label,undefined,{sensitivity:'base'});
    })
    .map(([key,group])=>({
      key,
      label:group.label,
      archived:false,
      songs:group.songs,
      totalBytes:group.songs.reduce((sum,song)=>sum+getSongMediaSizes(song).totalBytes,0),
    }));
  if(archivedSongs.length>0){
    groups.push({
      key:'archived',
      label:'Archived tracks',
      archived:true,
      songs:archivedSongs,
      totalBytes:archivedSongs.reduce((sum,song)=>sum+getSongMediaSizes(song).totalBytes,0),
    });
  }
  return groups;
}

export function planBackupSelection(
  allSongs:SongProject[],
  mode:BackupScopeMode,
  selectedSongIds:ReadonlySet<string>,
  includeReferencedOriginals:boolean,
):BackupSelectionPlan{
  let includedSongs:SongProject[];
  let excludedSongs:SongProject[];
  let referencedOriginals:SongProject[]=[];
  let includedReferencedOriginals:SongProject[]=[];
  let unselectedReferencedOriginals:SongProject[]=[];
  let mediaSelection:BackupMediaSelection|undefined;

  if(mode==='full'){
    includedSongs=[...allSongs];
    excludedSongs=[];
  }else{
    const directIds=new Set(allSongs.filter(song=>selectedSongIds.has(song.id)).map(song=>song.id));
    referencedOriginals=findReferencedOriginalSongs(allSongs,directIds).referencedSongs;
    const includedIds=new Set(directIds);
    if(includeReferencedOriginals){
      for(const original of referencedOriginals)includedIds.add(original.id);
      includedReferencedOriginals=referencedOriginals;
    }else{
      unselectedReferencedOriginals=referencedOriginals;
    }
    includedSongs=allSongs.filter(song=>includedIds.has(song.id));
    excludedSongs=allSongs.filter(song=>!includedIds.has(song.id));
    const selectedAlbums=[...new Set(includedSongs.flatMap(song=>song.album?.trim()?[song.album.trim()]:[]))]
      .sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:'base'}));
    mediaSelection={
      scope:'selected-media',
      includedTrackCount:includedSongs.length,
      excludedTrackCount:excludedSongs.length,
      totalLibraryTrackCount:allSongs.length,
      ...(selectedAlbums.length?{selectedAlbums}:{}),
    };
  }

  let estimatedMediaBytes=0;
  const oversizedFileSongs:Array<{song:SongProject;filename:string;bytes:number}>=[];
  for(const song of includedSongs){
    const sizes=getSongMediaSizes(song);
    estimatedMediaBytes+=sizes.totalBytes;
    for(const file of sizes.files){
      if(file.bytes>MAX_ARCHIVE_FILE_BYTES){
        oversizedFileSongs.push({song,filename:file.name,bytes:file.bytes});
      }
    }
  }
  const excludedMediaBytes=excludedSongs.reduce((sum,song)=>sum+getSongMediaSizes(song).totalBytes,0);

  return {
    mode,
    includedSongs,
    excludedSongs,
    referencedOriginals,
    includedReferencedOriginals,
    unselectedReferencedOriginals,
    estimatedMediaBytes,
    excludedMediaBytes,
    oversizedFileSongs,
    exceedsArchiveLimit:estimatedMediaBytes>MAX_ARCHIVE_BYTES,
    ...(mediaSelection?{mediaSelection}:{}),
  };
}

async function hash(blob:Blob){
  if(!globalThis.crypto?.subtle)throw new Error('This browser cannot verify backup media. Use a current browser on a secure connection.');
  const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
  return [...new Uint8Array(digest)].map(byte=>byte.toString(16).padStart(2,'0')).join('');
}

async function feed(blob:Blob,push:(chunk:Uint8Array,final:boolean)=>void){
  for(let offset=0;offset<blob.size;offset+=CHUNK){
    push(new Uint8Array(await blob.slice(offset,offset+CHUNK).arrayBuffer()),false);
  }
  push(new Uint8Array(),true);
}

function structuralBackup(manifest:Manifest){
  // Reuse all existing record/filename/MIME/review validation without creating
  // base64 copies of the real media. Actual file sizes and hashes are checked
  // independently before any archive is offered for restore.
  return validateBackup(JSON.stringify({
    ...manifest.backup,
    songs:manifest.songs.map(song=>{
      const record:Record<string,unknown>={...song.record};
      for(const slot of SLOTS){
        const ref=song.media[slot];
        record[slot]=ref?{name:ref.name,type:ref.type,data:'AA=='}:null;
      }
      return record;
    }),
  }));
}

export async function createBackupArchive(data:WorkspaceData,songs:SongProject[],mixerDraft?:MixerDraft,report:(message:string)=>void=()=>{},kittEntries:KittEntry[]=data.kittEntries??[],options?:CreateBackupArchiveOptions):Promise<Blob>{
  const mediaSelection=options?.mediaSelection?validateMediaSelection(options.mediaSelection,songs.length):undefined;
  const manifest:Manifest={application:'Aquifer archive',archiveVersion:ARCHIVE_VERSION,backup:createBackup(data,[],mixerDraft,kittEntries),songs:[],...(mediaSelection?{mediaSelection}:{})};
  const entries:Array<{path:string;blob:Blob}>=[];
  let total=0;
  for(const [index,song] of songs.entries()){
    const record={...song} as unknown as Record<string,unknown>;
    const media={} as Record<Slot,MediaRef|null>;
    for(const slot of SLOTS){
      const blob=song[slot];
      delete record[slot];
      if(!blob){media[slot]=null;continue;}
      assert(blob.size>0&&blob.size<=MAX_ARCHIVE_FILE_BYTES,'Each backup media file must be nonempty and no larger than 256 MiB.');
      total+=blob.size;
      assert(total<=MAX_ARCHIVE_BYTES,'The backup archive is larger than the supported 2 GiB limit.');
      const name=String(record[`${slot}Name`]??'');
      report(`Checking ${index+1} of ${songs.length} tracks: ${song.title}`);
      const path=`media/${index}/${slot}-${safeName(name)}`;
      media[slot]={path,name,type:blob.type,bytes:blob.size,sha256:await hash(blob)};
      entries.push({path,blob});
    }
    manifest.songs.push({record:record as unknown as ArchiveSong['record'],media});
  }
  structuralBackup(manifest);
  const manifestBlob=new Blob([JSON.stringify(manifest)],{type:'application/json'});
  assert(manifestBlob.size<=IMPORT_LIMITS.backupBytes,'Backup writing and metadata exceed the 75 MiB manifest limit.');
  entries.push({path:'manifest.json',blob:manifestBlob});
  entries.push({path:'manifest.sha256',blob:new Blob([await hash(manifestBlob)])});
  const parts:Blob[]=[];
  let failure:Error|null=null;
  let finished=false;
  const zip=new Zip((error,chunk,final)=>{
    if(error){failure=error;return;}
    parts.push(new Blob([new Uint8Array(chunk)]));
    finished=final;
  });
  try{
    for(const [index,entry] of entries.entries()){
      report(`Packing file ${index+1} of ${entries.length}…`);
      const file=new ZipPassThrough(entry.path);
      zip.add(file);
      await feed(entry.blob,(chunk,final)=>{if(failure)throw failure;file.push(chunk,final);});
    }
    zip.end();
    if(failure)throw failure;
    assert(finished,'The backup archive did not finish. No files were changed.');
    const result=new Blob(parts,{type:'application/zip'});
    assert(result.size<=MAX_ARCHIVE_BYTES,'The complete backup archive exceeds 2 GiB.');
    return result;
  }catch(error){zip.terminate();throw error;}
}

export async function readBackupArchive(file:Blob,report:(message:string)=>void=()=>{}):Promise<ArchivePreview>{
  assert(file.size>=22&&file.size<=MAX_ARCHIVE_BYTES,'Backup archives must be complete and no larger than 2 GiB.');
  const trailer=new DataView(await file.slice(-22).arrayBuffer());
  assert(trailer.getUint32(0,true)===0x06054b50&&trailer.getUint16(4,true)===0&&trailer.getUint16(6,true)===0&&trailer.getUint16(20,true)===0,'The archive is incomplete or is not an original CODETRY backup.');
  const entryCount=trailer.getUint16(10,true);
  assert(entryCount===trailer.getUint16(8,true)&&trailer.getUint32(12,true)+trailer.getUint32(16,true)+22===file.size,'The archive directory is incomplete.');
  const files=new Map<string,Blob>();
  const seen=new Set<string>();
  let total=0;
  const unzip=new Unzip(entry=>{
    assert(entry.compression===0,'Choose an original CODETRY backup archive; externally recompressed archives are not supported.');
    assert(entry.name==='manifest.json'||entry.name==='manifest.sha256'||/^media\/\d+\/(?:audio|cover|video|sourceAudio|mixedAudio)-[a-zA-Z0-9._-]+$/.test(entry.name),'The archive contains an unexpected file path.');
    assert(!seen.has(entry.name),'The archive contains duplicate file paths.');
    seen.add(entry.name);
    assert(seen.size<=IMPORT_LIMITS.backupRecords*5+2,'The archive contains too many files.');
    const parts:Blob[]=[];
    let size=0;
    entry.ondata=(error,chunk,final)=>{
      if(error)throw error;
      size+=chunk.byteLength;
      total+=chunk.byteLength;
      assert(size<=(entry.name==='manifest.json'?IMPORT_LIMITS.backupBytes:MAX_ARCHIVE_FILE_BYTES),'A file inside the backup exceeds its safety limit.');
      assert(total<=MAX_ARCHIVE_BYTES,'The extracted backup exceeds 2 GiB.');
      parts.push(new Blob([new Uint8Array(chunk)]));
      if(final)files.set(entry.name,new Blob(parts));
    };
    entry.start();
  });
  report('Reading backup archive…');
  await feed(file,(chunk,final)=>unzip.push(chunk,final));
  assert(files.size===seen.size&&seen.size===entryCount&&files.has('manifest.json')&&files.has('manifest.sha256'),'The archive is incomplete or missing its manifest.');
  const manifestDigest=await files.get('manifest.sha256')!.text();
  assert(/^[a-f0-9]{64}$/.test(manifestDigest)&&await hash(files.get('manifest.json')!)===manifestDigest,'The writing and metadata integrity check failed. Nothing was imported.');
  const raw:unknown=JSON.parse(await files.get('manifest.json')!.text());
  assert(object(raw)&&raw.application==='Aquifer archive'&&(raw.archiveVersion===1||raw.archiveVersion===ARCHIVE_VERSION)&&object(raw.backup)&&Array.isArray(raw.songs),'This is not a supported CODETRY backup archive.');
  assert(raw.songs.length<=IMPORT_LIMITS.backupRecords,'The archive contains too many songs.');
  const mediaSelection=raw.mediaSelection!==undefined?validateMediaSelection(raw.mediaSelection,raw.songs.length):undefined;
  const referenced=new Set<string>();
  for(const song of raw.songs){
    assert(object(song)&&object(song.record)&&object(song.media),'The archive contains invalid song metadata.');
    for(const slot of SLOTS){
      const ref=song.media[slot];
      if(ref===null)continue;
      assert(object(ref)&&typeof ref.path==='string'&&typeof ref.name==='string'&&typeof ref.type==='string'&&typeof ref.bytes==='number'&&Number.isSafeInteger(ref.bytes)&&ref.bytes>0&&typeof ref.sha256==='string'&&/^[a-f0-9]{64}$/.test(ref.sha256),'The archive contains an invalid media reference.');
      assert(!referenced.has(ref.path)&&ref.path!=='manifest.json','The archive reuses a media path.');
      referenced.add(ref.path);
      const blob=files.get(ref.path);
      assert(blob&&blob.size===ref.bytes,'The archive is missing a media file or its size does not match.');
    }
  }
  assert(referenced.size+2===files.size,'The archive contains unreferenced media files.');
  const manifest=raw as unknown as Manifest;
  const validated=structuralBackup(manifest);
  const decodedSongs:SongProject[]=[];
  for(const [index,song] of manifest.songs.entries()){
    const restored={...validated.songs![index]} as unknown as Record<string,unknown>;
    for(const slot of SLOTS){
      const ref=song.media[slot];
      if(!ref){restored[slot]=null;continue;}
      report(`Verifying ${index+1} of ${manifest.songs.length} tracks: ${song.record.title}`);
      const blob=files.get(ref.path)!;
      assert(await hash(blob)===ref.sha256,`Media integrity check failed for “${ref.name}”. Nothing was imported.`);
      restored[slot]=new Blob([blob],{type:ref.type});
    }
    decodedSongs.push(restored as unknown as SongProject);
  }
  // No base64 placeholder data crosses the restore boundary.
  const data={...validated,songs:[]};
  const summary=buildBackupPreview(data,file.size);
  if(mediaSelection)summary.mediaSelection=mediaSelection;
  summary.songs=decodedSongs.map(song=>({
    id:song.id,title:song.title||'Untitled song',
    mediaFiles:getSongMediaSizes(song).files.map(media=>({slot:media.kind,filename:media.name,bytes:media.bytes})),
  }));
  summary.mediaBytes=summary.songs.reduce((sum,song)=>sum+song.mediaFiles.reduce((size,media)=>size+media.bytes,0),0);
  return {data,decodedSongs,summary};
}
