export type ContentSourceHit = {
  kind:string;
  id:string;
  title:string;
  excerpt:string;
  rootId?:string;
  rootVersion?:string;
  sourceCitation?:string;
  communityId?:string;
  communityName?:string;
  localRegisterName?:string;
  localStatus?:'draft'|'unresolved'|'refused'|'accepted';
};
export type KittEntry = { id:string; role:'you'|'kitt'; text:string; createdAt:string; sources:ContentSourceHit[] };
export type SongTrackType='instrumental'|'soundbite'|'authored-song';
export type VideoAudioMode='silent'|'clips'|'soundtrack'|'blend';
export type SongProject = {
  id:string;
  title:string;
  album?:string;
  creator?:string;
  lyrics:string;
  audio:Blob|null;
  audioName:string;
  cover:Blob|null;
  coverName:string;
  video:Blob|null;
  videoName:string;
  coverVideo?:boolean;
  archived?:boolean;
  trackType?:SongTrackType;
  sourceAudio?:Blob|null;
  sourceAudioName?:string;
  mixedAudio?:Blob|null;
  mixedAudioName?:string;
  mainVolume?:number;
  sourceVolume?:number;
  sourceStartSeconds?:number;
  sourceEndSeconds?:number;
  mixStartSeconds?:number;
  mixInstructions?:string;
  mixLeadSourceId?:string;
  mixBackgroundSourceId?:string;
  mixSourceTitle?:string;
  mixLayerBaseId?:string;
  mixLayerBaseTitle?:string;
  mixLayerSourceIds?:string[];
  mixLayerSourceTitles?:string[];
  mixLayerStartSeconds?:number[];
  mixLayerTrimStartSeconds?:number[];
  mixLayerTrimEndSeconds?:number[];
  mixLayerVolumes?:number[];
  mixInstrumentalVolume?:number;
  mixSoundbiteVolume?:number;
  mixCutSeconds?:number;
  mixCutTrack?:'main'|'background';
  mixCutMode?:'halfway'|'natural_end';
  mixAfterCut?:'stay'|'rise'|'fade';
  videoMixSourceIds?:string[];
  videoMixSourceTitles?:string[];
  videoMixAudioMode?:VideoAudioMode;
  videoMixSoundtrackSourceId?:string;
  videoMixClipVolume?:number;
  videoMixSoundtrackVolume?:number;
  playlistOrder?:number;
  inPlaylist:boolean;
  published:boolean;
  /** Static bundled-media URLs streamed on demand until the user saves a local copy. */
  streamAudioUrl?:string;
  streamVideoUrl?:string;
  createdAt:string;
  updatedAt:string;
};
export type ContentWorkspace = { songs:SongProject[]; kittEntries:KittEntry[] };
export type VideoSequenceSelection={id:string;clipId:string;startSeconds:number;endSeconds:number};
export type MixerDraft = {
  instrumentalId:string;
  soundbiteIds:string[];
  layerStartSeconds:Record<string,number>;
  soundbiteTrimStartSeconds?:Record<string,number>;
  /** A value of 0 means use the soundbite's natural end. */
  soundbiteTrimEndSeconds?:Record<string,number>;
  soundbiteVolumes?:Record<string,number>;
  instrumentalVolume:number;
  /** Legacy shared level retained so older drafts and backups remain readable. */
  soundbiteVolume:number;
  archiveSoundbitesAfterMix:boolean;
  videoClipIds?:string[];
  videoSequence?:VideoSequenceSelection[];
  videoAudioMode?:VideoAudioMode;
  videoSoundtrackId?:string;
  videoClipVolume?:number;
  videoSoundtrackVolume?:number;
  videoTitle?:string;
};
export type BackupMedia = { name:string; type:string; data:string };
export type SongMediaSize = { kind:string; name:string; bytes:number };
export type BackupSong = Omit<SongProject,'audio'|'cover'|'video'|'sourceAudio'|'mixedAudio'> & {
  audio:BackupMedia|null;
  cover:BackupMedia|null;
  video:BackupMedia|null;
  sourceAudio?:BackupMedia|null;
  mixedAudio?:BackupMedia|null;
};
export type SongChange = { type:'songs-changed'; changedAt:string; removedIds?:string[]; reset?:boolean };
export type BrowserStorageEstimate = { usage:number; quota:number };

const DB_NAME='aquifer-content';
const DB_VERSION=2;
const SONG_CHANGE_CHANNEL='aquifer-content-song-changes';
const SONG_CHANGE_STORAGE_KEY='aquifer-content-song-changes';
const DEFAULT_SONGS_SEEDED_KEY='aquifer-content-default-songs-seeded-v1';

export type DefaultSongSeed = {
  id:string;
  title:string;
  album?:string;
  creator?:string;
  audioPath?:string;
  audioName?:string;
  videoPath?:string;
  videoName?:string;
  coverPath?:string;
  coverName?:string;
  lyrics?:string;
  inPlaylist?:boolean;
};

// Public default songs shipped with the static build (codetry.ca). Users can remove them;
// removal is remembered so they are not re-added on refresh.
export const DEFAULT_SONG_SEEDS:DefaultSongSeed[]=[
  {
    id:'default-mermaid-engine-4',
    title:'Mermaid Engine (4)',
    album:'CODETRY',
    creator:'Bobbie Parr',
    audioPath:'default-songs/mermaid-engine.mp3',
    audioName:'Mermaid Engine (4).mp3',
  },
];
export const MAX_SUNO_VIDEO_BYTES=20_000_000;
export const MAX_BACKUP_MEDIA_BYTES=50*1024*1024;
export const MAX_SOUND_BITE_LAYERS=12;
export const MAX_VIDEO_MIX_CLIPS=8;
export const MAX_VIDEO_MIX_INPUT_BYTES=80*1024*1024;
export const LOCAL_STORAGE_QUOTA_ERROR_MESSAGE='Your changes were not saved because this browser is out of storage space. Remove unneeded local media from your library, then try again. Your previously saved content is unchanged.';
const MEDIA_SLOTS=['audio','cover','video','sourceAudio','mixedAudio'] as const;
let songChangeChannel:BroadcastChannel|null|undefined;
let songChangeSubscriberCount=0;

export function localSaveErrorMessage(error:unknown,fallback:string):string{
  const visited=new Set<unknown>();
  let current=error;
  while(current!==null&&(typeof current==='object'||typeof current==='function')&&!visited.has(current)){
    visited.add(current);
    const candidate=current as {name?:unknown;code?:unknown;cause?:unknown};
    if(candidate.name==='QuotaExceededError'||candidate.code===22||candidate.code===1014)return LOCAL_STORAGE_QUOTA_ERROR_MESSAGE;
    current=candidate.cause;
  }
  return error instanceof Error&&error.message?error.message:fallback;
}

export async function estimateBrowserStorage():Promise<BrowserStorageEstimate|null>{
  if(typeof navigator==='undefined'||typeof navigator.storage?.estimate!=='function')return null;
  try{
    const estimate=await navigator.storage.estimate();
    if(typeof estimate.usage!=='number'||!Number.isFinite(estimate.usage)||estimate.usage<0)return null;
    if(typeof estimate.quota!=='number'||!Number.isFinite(estimate.quota)||estimate.quota<0)return null;
    return {usage:estimate.usage,quota:estimate.quota};
  }catch{
    return null;
  }
}

export function estimatedRemainingBrowserStorage(estimate:BrowserStorageEstimate):number{
  return Math.max(0,estimate.quota-estimate.usage);
}

export function getSongMediaSizes(song:SongProject):{files:SongMediaSize[];totalBytes:number}{
  const media:[string,string|undefined,Blob|null|undefined][]=[
    ['Audio',song.audioName,song.audio],
    ['Cover image',song.coverName,song.cover],
    ['MP4 video',song.videoName,song.video],
    ['Source audio',song.sourceAudioName,song.sourceAudio],
    ['Mixed audio',song.mixedAudioName,song.mixedAudio],
  ];
  const files=media.flatMap(([kind,name,blob])=>blob?[{kind,name:name||kind,bytes:blob.size}]:[]);
  return {files,totalBytes:files.reduce((total,file)=>total+file.bytes,0)};
}

export function getSongReferencedSourceIds(song:SongProject):string[]{
  const ids=new Set<string>();
  if(song.mixLayerBaseId)ids.add(song.mixLayerBaseId);
  if(song.mixLeadSourceId)ids.add(song.mixLeadSourceId);
  if(song.mixBackgroundSourceId)ids.add(song.mixBackgroundSourceId);
  if(song.videoMixSoundtrackSourceId)ids.add(song.videoMixSoundtrackSourceId);
  for(const id of song.mixLayerSourceIds??[]){
    if(id)ids.add(id);
  }
  for(const id of song.videoMixSourceIds??[]){
    if(id)ids.add(id);
  }
  ids.delete(song.id);
  return [...ids];
}

export function findReferencedOriginalSongs(
  allSongs:SongProject[],
  selectedSongIds:ReadonlySet<string>,
):{referencedSongs:SongProject[];missingSourceIds:string[]}{
  const byId=new Map(allSongs.map(song=>[song.id,song]));
  const visited=new Set<string>(selectedSongIds);
  const queue=[...selectedSongIds];
  const referencedSongs:SongProject[]=[];
  const missingSourceIds=new Set<string>();

  while(queue.length>0){
    const currentId=queue.shift()!;
    const song=byId.get(currentId);
    if(!song)continue;
    for(const sourceId of getSongReferencedSourceIds(song)){
      if(visited.has(sourceId))continue;
      visited.add(sourceId);
      const sourceSong=byId.get(sourceId);
      if(sourceSong){
        referencedSongs.push(sourceSong);
        queue.push(sourceId);
      }else{
        missingSourceIds.add(sourceId);
      }
    }
  }
  return {referencedSongs,missingSourceIds:[...missingSourceIds]};
}

export function sortSongsByMediaSize(songs:SongProject[],direction:'largest'|'smallest'):SongProject[]{
  return songs
    .map((song,index)=>({song,index,media:getSongMediaSizes(song)}))
    .sort((a,b)=>{
      const aHasMedia=a.media.files.length>0;
      const bHasMedia=b.media.files.length>0;
      if(aHasMedia!==bHasMedia)return aHasMedia?-1:1;
      if(!aHasMedia)return a.index-b.index;
      const sizeDifference=a.media.totalBytes-b.media.totalBytes;
      if(sizeDifference!==0)return direction==='largest'?-sizeDifference:sizeDifference;
      return a.index-b.index;
    })
    .map(({song})=>song);
}

export function sortPlaylistSongs(songs:SongProject[]):SongProject[]{
  return songs.filter(song=>song.inPlaylist).sort((a,b)=>{
    const aOrder=a.playlistOrder;
    const bOrder=b.playlistOrder;
    // Keep saved positions first; older records without positions use creation time and ID as a stable fallback.
    if(typeof aOrder==='number'&&Number.isFinite(aOrder)&&typeof bOrder==='number'&&Number.isFinite(bOrder)&&aOrder!==bOrder)return aOrder-bOrder;
    if(typeof aOrder==='number'&&Number.isFinite(aOrder)&&!(typeof bOrder==='number'&&Number.isFinite(bOrder)))return -1;
    if(!(typeof aOrder==='number'&&Number.isFinite(aOrder))&&typeof bOrder==='number'&&Number.isFinite(bOrder))return 1;
    return a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id);
  });
}

function releaseSongChangeChannel(){
  if(songChangeSubscriberCount!==0||!songChangeChannel)return;
  songChangeChannel.close();
  songChangeChannel=undefined;
}

function getSongChangeChannel():BroadcastChannel|null{
  if(songChangeChannel!==undefined)return songChangeChannel;
  songChangeChannel=typeof BroadcastChannel==='undefined'?null:new BroadcastChannel(SONG_CHANGE_CHANNEL);
  return songChangeChannel;
}

function announceSongChange(change:SongChange){
  const channel=getSongChangeChannel();
  if(channel){
    channel.postMessage(change);
    releaseSongChangeChannel();
    return;
  }
  try{
    localStorage.setItem(SONG_CHANGE_STORAGE_KEY,JSON.stringify(change));
    localStorage.removeItem(SONG_CHANGE_STORAGE_KEY);
  }catch{
    // IndexedDB remains authoritative; storage notifications are only a compatibility fallback.
  }
}

export function subscribeToSongChanges(listener:(change:SongChange)=>void):()=>void{
  const channel=getSongChangeChannel();
  if(channel){
    const handleMessage=(event:MessageEvent<unknown>)=>{
      const change=event.data as Partial<SongChange>|null;
      if(change?.type==='songs-changed'&&typeof change.changedAt==='string')listener(change as SongChange);
    };
    channel.addEventListener('message',handleMessage);
    songChangeSubscriberCount++;
    return ()=>{
      channel.removeEventListener('message',handleMessage);
      songChangeSubscriberCount--;
      releaseSongChangeChannel();
    };
  }
  const handleStorage=(event:StorageEvent)=>{
    if(event.key!==SONG_CHANGE_STORAGE_KEY||!event.newValue)return;
    try{
      const change=JSON.parse(event.newValue) as Partial<SongChange>;
      if(change.type==='songs-changed'&&typeof change.changedAt==='string')listener(change as SongChange);
    }catch{
      // Ignore malformed notifications; the next successful change will refresh the library.
    }
  };
  window.addEventListener('storage',handleStorage);
  return ()=>window.removeEventListener('storage',handleStorage);
}

export function nextSongUpdatedAt(previous?:string):string{
  const previousTime=previous?Date.parse(previous):Number.NaN;
  return new Date(Number.isFinite(previousTime)?Math.max(Date.now(),previousTime+1):Date.now()).toISOString();
}

export function mergeSongSnapshots(current:SongProject[],refreshed:SongProject[],change?:SongChange):SongProject[]{
  const songsById=new Map(current.map(song=>[song.id,song]));
  for(const refreshedSong of refreshed){
    const currentSong=songsById.get(refreshedSong.id);
    if(!currentSong||Date.parse(refreshedSong.updatedAt)>Date.parse(currentSong.updatedAt)){
      songsById.set(refreshedSong.id,refreshedSong);
    }
  }
  if(change?.removedIds){
    for(const id of change.removedIds){
      const currentSong=songsById.get(id);
      if(!currentSong||Date.parse(currentSong.updatedAt)<=Date.parse(change.changedAt))songsById.delete(id);
    }
  }
  if(change?.reset){
    for(const [id,song] of songsById){
      if(Date.parse(song.updatedAt)<=Date.parse(change.changedAt))songsById.delete(id);
    }
  }
  return [...songsById.values()].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
}

function mediaValidationError(slot:typeof MEDIA_SLOTS[number],name:string,type:string):string|null{
  if(!name||name.length>512)return 'Song media filenames must be between 1 and 512 characters.';
  if(slot==='audio'||slot==='sourceAudio'||slot==='mixedAudio'){
    return /\.mp3$/i.test(name)&&(!type||['audio/mpeg','audio/mp3','application/octet-stream'].includes(type))
      ?null:`${name}: song audio must be an MP3 file.`;
  }
  if(slot==='video'){
    return /\.mp4$/i.test(name)&&(!type||type==='video/mp4')
      ?null:`${name}: song video must be an MP4 file.`;
  }
  const extension=name.toLowerCase().match(/\.(png|jpe?g|webp|gif|avif|bmp|ico)$/)?.[1];
  const mimeByExtension:Record<string,string[]>={png:['image/png'],jpg:['image/jpeg'],jpeg:['image/jpeg'],webp:['image/webp'],gif:['image/gif'],avif:['image/avif'],bmp:['image/bmp','image/x-ms-bmp'],ico:['image/x-icon','image/vnd.microsoft.icon']};
  return extension&&(!type||mimeByExtension[extension]?.includes(type))
    ?null:`${name}: cover must be a supported raster image.`;
}

function blobToBase64(blob:Blob):Promise<string>{
  return blob.arrayBuffer().then(buffer=>{
    const bytes=new Uint8Array(buffer);
    let binary='';
    const chunkSize=0x8000;
    for(let offset=0;offset<bytes.length;offset+=chunkSize){
      binary+=String.fromCharCode(...bytes.subarray(offset,offset+chunkSize));
    }
    return btoa(binary);
  });
}

function base64ToBlob(data:string,type:string):Blob{
  const binary=atob(data);
  const bytes=new Uint8Array(binary.length);
  for(let index=0;index<binary.length;index++)bytes[index]=binary.charCodeAt(index);
  return new Blob([bytes],{type});
}

export function restoreBackupSong(song:BackupSong):SongProject{
  const restored={...song} as unknown as SongProject;
  for(const slot of MEDIA_SLOTS){
    const media=song[slot] as BackupMedia|null|undefined;
    if(media){
      (restored as unknown as Record<string,unknown>)[slot]=base64ToBlob(media.data,media.type);
      const nameKey=`${slot}Name`;
      (restored as unknown as Record<string,unknown>)[nameKey]=media.name;
    }else{
      (restored as unknown as Record<string,unknown>)[slot]=null;
    }
  }
  return restored;
}

export function validateSunoVideo(file:Pick<File,'name'|'type'|'size'>):string|null{
  const hasMp4Extension=file.name.toLowerCase().endsWith('.mp4');
  const hasMp4Mime=!file.type||file.type==='video/mp4';
  if(!hasMp4Extension||!hasMp4Mime)return 'Choose an MP4 video exported from Suno.';
  if(file.size>=MAX_SUNO_VIDEO_BYTES)return 'Suno MP4 files must be under 20 MB.';
  return null;
}

function openContentDb():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    if(!('indexedDB' in window)){reject(new Error('Local browser storage is unavailable.'));return;}
    const request=indexedDB.open(DB_NAME,DB_VERSION);
    request.onupgradeneeded=()=>{
      const db=request.result;
      if(!db.objectStoreNames.contains('songs'))db.createObjectStore('songs',{keyPath:'id'});
      if(!db.objectStoreNames.contains('kittEntries'))db.createObjectStore('kittEntries',{keyPath:'id'});
      if(!db.objectStoreNames.contains('mixerDrafts'))db.createObjectStore('mixerDrafts');
    };
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error??new Error('Could not open the local content library.'));
  });
}

function run<T>(storeName:'songs'|'kittEntries',mode:IDBTransactionMode,action:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
  return openContentDb().then(db=>new Promise((resolve,reject)=>{
    let tx:IDBTransaction;
    try{tx=db.transaction(storeName,mode);}catch(error){db.close();reject(error);return;}
    let request:IDBRequest<T>;
    try{request=action(tx.objectStore(storeName));}catch(error){db.close();reject(error);return;}
    let result:T;
    request.onsuccess=()=>{result=request.result;};
    tx.oncomplete=()=>{db.close();resolve(result);};
    tx.onabort=()=>{db.close();reject(tx.error??request.error??new Error('Local content storage was rolled back.'));};
  }));
}

function resolveSeedUrl(path:string):string{
  const base=(import.meta as unknown as {env?:{BASE_URL?:string}}).env?.BASE_URL||'/';
  return `${base.replace(/\/?$/,'/')}${path.replace(/^\//,'')}`;
}

async function loadDefaultSongSeeds():Promise<DefaultSongSeed[]>{
  // Canonical source: public/default-songs/index.json (edit this to add songs).
  // Only seed when the manifest is actually reachable from this origin; never seed phantom
  // stream entries on a connection failure (and do not mark as seeded so we retry next visit).
  try{
    const base=(import.meta as unknown as {env?:{BASE_URL?:string}}).env?.BASE_URL||'/';
    const url=`${base.replace(/\/?$/,'/')}default-songs/index.json`;
    const res=await fetch(url,{cache:'no-store'});
    if(res.ok){
      const data=await res.json();
      if(Array.isArray(data)){
        const seeds=data.filter((x):x is DefaultSongSeed=>x&&typeof x==='object'&&typeof x.id==='string'&&typeof x.title==='string'&&((typeof x.audioPath==='string'&&typeof x.audioName==='string')||(typeof x.videoPath==='string'&&typeof x.videoName==='string')));
        if(seeds.length>0) return seeds;
      }
    }
  }catch{/* manifest unreachable; skip seeding for now */}
  return [];
}

export const contentRepository={
  async ensureDefaultSongs():Promise<SongProject[]>{
    try{
      if(localStorage.getItem(DEFAULT_SONGS_SEEDED_KEY)==='1')return [];
    }catch{/* ignore */}
    const seeds=await loadDefaultSongSeeds();
    if(seeds.length===0)return [];
    // Build lightweight local metadata only (0 MB forced media download on first load).
    // Songs stream from /default-songs/ on play (runtime-cached by the service worker for offline
    // listening) and only download into IndexedDB when the user saves them to device or mixes them.
    const now=new Date().toISOString();
    const candidates:SongProject[]=[];
    for(const [index,seed] of seeds.entries()){
      const wantsPlaylist=seed.inPlaylist??Boolean(seed.audioPath);
      if(!seed.audioPath&&!seed.videoPath) continue;
      const audio=null;
      const video=null;
      const cover=null;
      candidates.push({
        id:seed.id,
        title:seed.title,
        album:seed.album??'',
        creator:seed.creator??'',
        lyrics:seed.lyrics??'',
        audio,
        audioName:seed.audioName??'',
        streamAudioUrl:audio?undefined:(seed.audioPath?resolveSeedUrl(seed.audioPath):undefined),
        cover,
        coverName:seed.coverName??'',
        video,
        videoName:seed.videoName??'',
        streamVideoUrl:video?undefined:(seed.videoPath?resolveSeedUrl(seed.videoPath):undefined),
        archived:false,
        sourceAudio:null,
        sourceAudioName:'',
        mixedAudio:null,
        mixedAudioName:'',
        mainVolume:1,
        sourceVolume:0.25,
        sourceStartSeconds:0,
        sourceEndSeconds:0,
        mixStartSeconds:0,
        inPlaylist:wantsPlaylist,
        playlistOrder:index,
        published:false,
        createdAt:now,
        updatedAt:now,
      });
    }
    if(candidates.length===0) return [];
    // Check-and-seed atomically in ONE readwrite transaction so concurrent uploads/clears cannot race.
    const db=await openContentDb();
    let didSeed=false;
    try{
      await new Promise<void>((resolve,reject)=>{
        let tx:IDBTransaction;
        try{tx=db.transaction('songs','readwrite');}catch(error){reject(error);return;}
        let failure:unknown;
        tx.oncomplete=()=>{resolve();};
        tx.onerror=()=>{failure??=tx.error??new Error('Default songs could not be saved.');};
        tx.onabort=()=>{reject(failure??tx.error??new Error('Default song setup was rolled back.'));};
        try{
          const store=tx.objectStore('songs');
          const countRequest=store.count();
          countRequest.onsuccess=()=>{
            let alreadySeeded=false;
            try{alreadySeeded=localStorage.getItem(DEFAULT_SONGS_SEEDED_KEY)==='1';}catch{}
            // Only seed a pristine library. If the user has any songs (or previously removed defaults), do nothing.
            if(alreadySeeded||countRequest.result>0){
              try{localStorage.setItem(DEFAULT_SONGS_SEEDED_KEY,'1');}catch{}
              return;
            }
            try{
              for(const song of candidates){
                const request=store.put(song);
                request.onerror=()=>{failure=request.error??new Error('A default song could not be saved.');};
              }
              didSeed=true;
            }catch(error){
              failure=error;
              try{tx.abort();}catch{reject(error as Error);}
            }
          };
          countRequest.onerror=()=>{failure=countRequest.error??new Error('Could not inspect the song library.');};
        }catch(error){
          failure=error;
          try{tx.abort();}catch{reject(error as Error);}
        }
      });
    }finally{
      db.close();
    }
    if(!didSeed) return [];
    try{localStorage.setItem(DEFAULT_SONGS_SEEDED_KEY,'1');}catch{}
    announceSongChange({type:'songs-changed',changedAt:nextSongUpdatedAt()});
    return candidates;
  },
  async loadMixerDraft():Promise<MixerDraft|null>{
    const db=await openContentDb();
    return new Promise((resolve,reject)=>{
      let tx:IDBTransaction;
      try{tx=db.transaction('mixerDrafts','readonly');}catch(error){db.close();reject(error);return;}
      const request=tx.objectStore('mixerDrafts').get('active');
      let result:MixerDraft|null=null;
      request.onsuccess=()=>{result=request.result??null;};
      tx.oncomplete=()=>{db.close();resolve(result);};
      tx.onabort=()=>{db.close();reject(tx.error??request.error??new Error('The mixer draft could not be loaded.'));};
    });
  },
  async saveMixerDraft(draft:MixerDraft):Promise<void>{
    const db=await openContentDb();
    await new Promise<void>((resolve,reject)=>{
      let tx:IDBTransaction;
      try{tx=db.transaction('mixerDrafts','readwrite');}catch(error){db.close();reject(error);return;}
      let failure:unknown;
      tx.oncomplete=()=>{db.close();resolve();};
      tx.onerror=()=>{failure??=tx.error??new Error('The mixer draft could not be saved.');};
      tx.onabort=()=>{db.close();reject(failure??tx.error??new Error('The mixer draft save was rolled back.'));};
      try{
        const request=tx.objectStore('mixerDrafts').put(draft,'active');
        request.onerror=()=>{failure=request.error??new Error('The mixer draft could not be saved.');};
      }catch(error){
        failure=error;
        try{tx.abort();}catch{db.close();reject(error);}
      }
    });
  },
  async load():Promise<ContentWorkspace>{
    const [songs,kittEntries]=await Promise.all([
      run<SongProject[]>('songs','readonly',store=>store.getAll()),
      run<KittEntry[]>('kittEntries','readonly',store=>store.getAll()),
    ]);
    return {songs:songs.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)),kittEntries:kittEntries.sort((a,b)=>a.createdAt.localeCompare(b.createdAt))};
  },
  async exportSongs():Promise<BackupSong[]>{
    const songs=(await this.load()).songs;
    const totalBytes=songs.reduce((total,song)=>total+MEDIA_SLOTS.reduce((subtotal,slot)=>subtotal+(song[slot]?.size??0),0),0);
    if(totalBytes>MAX_BACKUP_MEDIA_BYTES)throw new Error('Song media exceeds the 50 MiB backup limit. Remove some media or export fewer tracks first.');
    return Promise.all(songs.map(async song=>{
      const backup={...song} as unknown as Record<string,unknown>;
      for(const slot of MEDIA_SLOTS){
        const blob=song[slot];
        const name=(song as unknown as Record<string,unknown>)[`${slot}Name`];
        if(!blob){backup[slot]=null;continue;}
        const filename=typeof name==='string'?name:'';
        const error=mediaValidationError(slot,filename,blob.type);
        if(error)throw new Error(error);
        backup[slot]={name:filename,type:blob.type,data:await blobToBase64(blob)};
      }
      return backup as unknown as BackupSong;
    }));
  },
  async importSongs(songs:SongProject[]):Promise<{imported:number;skipped:number;addedIds:string[]}>{
    const incomingIds=new Set<string>();
    for(const song of songs){
      if(incomingIds.has(song.id))throw new Error(`The backup contains duplicate song ID “${song.id}”. Nothing was imported.`);
      incomingIds.add(song.id);
    }
    const existing=(await this.load()).songs;
    const existingById=new Map(existing.map(song=>[song.id,song]));
    const additions:SongProject[]=[];
    let skipped=0;
    for(const song of songs){
      const match=existingById.get(song.id);
      if(!match){additions.push(song);continue;}
      if(!await sameSong(match,song))throw new Error(`Song ID “${song.id}” conflicts with an existing song. No backup records were restored.`);
      skipped++;
    }
    if(!additions.length)return {imported:0,skipped,addedIds:[]};
    const db=await openContentDb();
    return new Promise((resolve,reject)=>{
      let tx:IDBTransaction;
      try{tx=db.transaction('songs','readwrite');}catch(error){db.close();reject(error);return;}
      let failure:unknown;
      let settled=false;
      tx.oncomplete=()=>{
        if(settled)return;
        settled=true;
        db.close();
        announceSongChange({type:'songs-changed',changedAt:nextSongUpdatedAt(),});
        resolve({imported:additions.length,skipped,addedIds:additions.map(song=>song.id)});
      };
      tx.onerror=()=>{if(!failure)failure=tx.error??new Error('Song media could not be restored.');};
      tx.onabort=()=>{
        if(settled)return;
        settled=true;
        db.close();
        reject(failure??tx.error??new Error('Song media restore was rolled back.'));
      };
      try{
        for(const song of additions){
          const request=tx.objectStore('songs').add(song);
          request.onerror=()=>{if(!failure)failure=request.error??new Error('Song media could not be restored.');};
        }
      }catch(error){
        failure=error;
        try{tx.abort();}catch{
          if(!settled){settled=true;db.close();reject(error);}
        }
      }
    });
  },
  async importKittEntries(entries:KittEntry[]):Promise<{imported:number;skipped:number;addedIds:string[]}>{
    const incomingIds=new Set<string>();
    for(const entry of entries){
      if(incomingIds.has(entry.id))throw new Error(`The backup contains duplicate KITT entry ID “${entry.id}”. Nothing was imported.`);
      incomingIds.add(entry.id);
    }
    if(!entries.length)return {imported:0,skipped:0,addedIds:[]};
    const db=await openContentDb();
    return new Promise((resolve,reject)=>{
      let tx:IDBTransaction;
      try{tx=db.transaction('kittEntries','readwrite');}catch(error){db.close();reject(error);return;}
      let failure:unknown;
      let result={imported:0,skipped:0,addedIds:[] as string[]};
      tx.oncomplete=()=>{db.close();failure?reject(failure):resolve(result);};
      tx.onerror=()=>{failure??=tx.error??new Error('KITT conversation history could not be restored.');};
      tx.onabort=()=>{db.close();reject(failure??tx.error??new Error('KITT conversation history restore was rolled back.'));};
      const store=tx.objectStore('kittEntries');
      const lookup=store.getAll();
      lookup.onerror=()=>{failure=lookup.error??new Error('Saved KITT conversation history could not be checked.');};
      lookup.onsuccess=()=>{
        try{
          const existingById=new Map((lookup.result as KittEntry[]).map(entry=>[entry.id,entry]));
          const additions:KittEntry[]=[];
          let skipped=0;
          for(const entry of entries){
            const match=existingById.get(entry.id);
            if(!match){additions.push(entry);continue;}
            if(canonicalJson(match)!==canonicalJson(entry))throw new Error(`KITT entry ID “${entry.id}” conflicts with a saved conversation. No backup records were restored.`);
            skipped++;
          }
          result={imported:additions.length,skipped,addedIds:additions.map(entry=>entry.id)};
          for(const entry of additions){
            const request=store.add(entry);
            request.onerror=()=>{failure=request.error??new Error('KITT conversation history could not be restored.');};
          }
        }catch(error){
          failure=error;
          try{tx.abort();}catch{db.close();reject(error);}
        }
      };
    });
  },
  async removeKittEntries(ids:string[]):Promise<void>{
    if(!ids.length)return;
    const db=await openContentDb();
    await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction('kittEntries','readwrite');
      const store=tx.objectStore('kittEntries');
      for(const id of ids)store.delete(id);
      tx.oncomplete=()=>{db.close();resolve();};
      tx.onerror=()=>{db.close();reject(tx.error??new Error('KITT conversation restore rollback failed.'));};
      tx.onabort=()=>{db.close();reject(tx.error??new Error('KITT conversation restore rollback was cancelled.'));};
    });
  },
  async removeSongs(ids:string[]):Promise<void>{
    if(!ids.length)return;
    const db=await openContentDb();
    await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction('songs','readwrite');
      const store=tx.objectStore('songs');
      for(const id of ids)store.delete(id);
      tx.oncomplete=()=>{db.close();announceSongChange({type:'songs-changed',changedAt:nextSongUpdatedAt(),removedIds:[...ids]});resolve();};
      tx.onerror=()=>{db.close();reject(tx.error??new Error('Could not roll back imported songs.'));};
      tx.onabort=()=>{db.close();reject(tx.error??new Error('Song rollback was cancelled.'));};
    });
  },
  async saveSong(song:SongProject):Promise<IDBValidKey>{
    const updated={...song,updatedAt:nextSongUpdatedAt(song.updatedAt)};
    const key=await run<IDBValidKey>('songs','readwrite',store=>store.put(updated));
    announceSongChange({type:'songs-changed',changedAt:updated.updatedAt});
    return key;
  },
  async saveSongs(songs:SongProject[]):Promise<SongProject[]>{
    if(!songs.length)return [];
    const updated=songs.map(song=>({...song,updatedAt:nextSongUpdatedAt(song.updatedAt)}));
    const db=await openContentDb();
    await new Promise<void>((resolve,reject)=>{
      let tx:IDBTransaction;
      try{tx=db.transaction('songs','readwrite');}catch(error){db.close();reject(error);return;}
      let failure:unknown;
      tx.oncomplete=()=>{
        db.close();
        announceSongChange({type:'songs-changed',changedAt:updated.reduce((latest,song)=>song.updatedAt>latest?song.updatedAt:latest,'')});
        resolve();
      };
      tx.onerror=()=>{if(!failure)failure=tx.error??new Error('The track updates could not be saved.');};
      tx.onabort=()=>{
        db.close();
        reject(failure??tx.error??new Error('The track updates were rolled back.'));
      };
      try{
        const store=tx.objectStore('songs');
        for(const song of updated){
          const request=store.put(song);
          request.onerror=()=>{if(!failure)failure=request.error??new Error('A track update could not be saved.');};
        }
      }catch(error){
        failure=error;
        try{tx.abort();}catch{db.close();reject(error);}
      }
    });
    return updated;
  },
  async saveSunoVideo(song:SongProject,file:File):Promise<SongProject>{
    const validationError=validateSunoVideo(file);
    if(validationError)throw new Error(validationError);
    const updated={...song,video:file,videoName:file.name,updatedAt:nextSongUpdatedAt(song.updatedAt)};
    try{
      await this.saveSong(updated);
    }catch(error){
      throw new Error('Could not save this MP4 to the local content library. Any previously saved video is unchanged.',{cause:error});
    }
    return updated;
  },
  async removeVideo(song:SongProject):Promise<SongProject>{
    const updated:SongProject={
      ...song,
      video:null,
      videoName:'',
      coverVideo:false,
      published:song.published&&Boolean(song.audio||song.mixedAudio||song.sourceAudio),
      updatedAt:nextSongUpdatedAt(song.updatedAt),
    };
    await this.saveSong(updated);
    return updated;
  },
  async removeAudio(song:SongProject):Promise<SongProject>{
    const updated:SongProject={
      ...song,
      audio:null,
      audioName:'',
      mixedAudio:null,
      mixedAudioName:'',
      sourceAudio:null,
      sourceAudioName:'',
      inPlaylist:false,
      published:song.published&&Boolean(song.video),
      updatedAt:nextSongUpdatedAt(song.updatedAt),
    };
    await this.saveSong(updated);
    return updated;
  },
  async removeCover(song:SongProject):Promise<SongProject>{
    const updated:SongProject={
      ...song,
      cover:null,
      coverName:'',
      updatedAt:nextSongUpdatedAt(song.updatedAt),
    };
    await this.saveSong(updated);
    return updated;
  },
  saveEntry:(entry:KittEntry)=>run<IDBValidKey>('kittEntries','readwrite',store=>store.put(entry)),
  async clear(){
    const db=await openContentDb();
    await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction(['songs','kittEntries','mixerDrafts'],'readwrite');
      tx.objectStore('songs').clear();tx.objectStore('kittEntries').clear();tx.objectStore('mixerDrafts').clear();
      tx.oncomplete=()=>{db.close();try{localStorage.setItem(DEFAULT_SONGS_SEEDED_KEY,'1');}catch{}announceSongChange({type:'songs-changed',changedAt:nextSongUpdatedAt(),reset:true});resolve();};
      tx.onerror=()=>{db.close();reject(tx.error??new Error('Could not clear the local content library.'));};
      tx.onabort=()=>{db.close();reject(tx.error??new Error('Content library clear was rolled back.'));};
    });
  },
};

function canonicalJson(value:unknown):string{
  if(Array.isArray(value))return `[${value.map(canonicalJson).join(',')}]`;
  if(value!==null&&typeof value==='object'){
    const record=value as Record<string,unknown>;
    return `{${Object.keys(record).sort().filter(key=>record[key]!==undefined).map(key=>`${JSON.stringify(key)}:${canonicalJson(record[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

async function sameSong(left:SongProject,right:SongProject):Promise<boolean>{
  const comparable=(song:SongProject)=>{
    const {audio,cover,video,sourceAudio,mixedAudio,...metadata}=song;
    return JSON.stringify(metadata);
  };
  if(comparable(left)!==comparable(right))return false;
  for(const slot of MEDIA_SLOTS){
    const a=left[slot]??null;
    const b=right[slot]??null;
    if(a===null||b===null){if(a!==b)return false;continue;}
    if(a.size!==b.size||a.type!==b.type)return false;
    const [aBytes,bBytes]=await Promise.all([a.arrayBuffer(),b.arrayBuffer()]);
    const aView=new Uint8Array(aBytes);
    const bView=new Uint8Array(bBytes);
    if(aView.some((byte,index)=>byte!==bView[index]))return false;
  }
  return true;
}

export function newSongProject():SongProject{
  const now=new Date().toISOString();
  return {id:globalThis.crypto?.randomUUID?.()??`${Date.now()}-${Math.random().toString(36).slice(2)}`,title:'Untitled song',album:'',creator:'',lyrics:'',audio:null,audioName:'',cover:null,coverName:'',video:null,videoName:'',archived:false,sourceAudio:null,sourceAudioName:'',mixedAudio:null,mixedAudioName:'',mainVolume:1,sourceVolume:0.25,sourceStartSeconds:0,sourceEndSeconds:0,mixStartSeconds:0,inPlaylist:false,published:false,createdAt:now,updatedAt:now};
}

