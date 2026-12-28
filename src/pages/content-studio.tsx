import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowDown, ArrowUp, AudioLines, ChevronDown, Download, Film, Image, Music2, Radio, Trash2, Upload, X } from 'lucide-react';
import { Link } from 'wouter';
import { MAX_SOUND_BITE_LAYERS, MAX_SUNO_VIDEO_BYTES, MAX_VIDEO_MIX_INPUT_BYTES, contentRepository, estimateBrowserStorage, estimatedRemainingBrowserStorage, getSongMediaSizes, localSaveErrorMessage, mergeSongSnapshots, newSongProject, nextSongUpdatedAt, sortPlaylistSongs, sortSongsByMediaSize, subscribeToSongChanges, type BrowserStorageEstimate, type ContentWorkspace, type MixerDraft, type SongProject, type SongTrackType, type VideoAudioMode, type VideoSequenceSelection } from '../lib/content-repository';
import { createCoverMp4, createVideoMontageMp4, detectVideoSceneCuts, extractAudioFromVideo, getAudioDuration, getVideoDuration, mixAudioLayers, type CoverMp4ProgressStage, type VideoMontageProgressStage } from '../lib/audio-mixer';
import { createCoverTitleCard } from '../lib/cover-art';
import LayeredMixPreview, { RenderedMixPreview, type LayeredMixPreviewHandle, type PreviewLayer, SoundbiteWaveform, TrimmedSoundbiteAudition } from '../components/layered-mix-preview';
import { getFailedMediaUploads, keepFailedMediaUpload, loadFailedMediaUploads, removeFailedMediaUpload, subscribeToFailedMediaUploads } from '../lib/failed-media-uploads';
import VideoClipMixer from '../components/video-clip-mixer';
import { resolveSoundbiteTrim } from '../lib/layer-mix-plan';

const emptyContent=():ContentWorkspace=>({songs:[],kittEntries:[]});
const publicMixerMode=(import.meta.env as {VITE_PUBLIC_MIXER_MODE?:string}).VITE_PUBLIC_MIXER_MODE==='1';
const TRACK_TYPE_OPTIONS=[
  {value:'instrumental',label:'Instrumental'},
  {value:'soundbite',label:'Soundbite'},
  {value:'authored-song',label:'Authored song'},
] as const satisfies {value:SongTrackType;label:string}[];
const TRACK_TYPE_FILTERS=[
  {value:'all',label:'All tracks'},
  ...TRACK_TYPE_OPTIONS.map(option=>({value:option.value,label:option.label})),
  {value:'uncategorized',label:'Uncategorized'},
] as const;
type TrackTypeFilter=typeof TRACK_TYPE_FILTERS[number]['value'];
type TrackSizeSort='recent'|'largest'|'smallest';
function trackTypeLabel(value:SongTrackType|undefined){return TRACK_TYPE_OPTIONS.find(option=>option.value===value)?.label??'Uncategorized';}
const formatAudioDuration=(seconds:number)=>{
  const value=Math.max(0,Math.floor(seconds));
  return `${Math.floor(value/60)}:${String(value%60).padStart(2,'0')}`;
};
const formatAudioTrimTime=(seconds:number)=>{
  const value=Math.round(Math.max(0,seconds)*10)/10;
  const minutes=Math.floor(value/60);
  return `${minutes}:${(value-minutes*60).toFixed(1).padStart(4,'0')}`;
};

function hasUnstoredStreamMedia(song:SongProject){
  const hasLocalAudio=Boolean(song.audio||song.mixedAudio||song.sourceAudio);
  return Boolean((!hasLocalAudio&&song.streamAudioUrl)||(!song.video&&song.streamVideoUrl));
}
function songHasAnyMedia(song:SongProject){
  return Boolean(song.audio||song.mixedAudio||song.sourceAudio||song.video||song.streamAudioUrl||song.streamVideoUrl);
}
async function fetchStreamBlob(url:string,label:string):Promise<Blob>{
  const response=await fetch(url,{cache:'force-cache'});
  if(!response.ok)throw new Error(`Could not download ${label}. Check your connection and try again.`);
  return response.blob();
}

function useBlobUrl(blob:Blob|null|undefined){
  const [resource,setResource]=useState<{blob:Blob;url:string}|null>(null);
  useEffect(()=>{
    if(!blob){setResource(null);return;}
    const next=URL.createObjectURL(blob);
    setResource({blob,url:next});
    return()=>URL.revokeObjectURL(next);
  },[blob]);
  return resource&&resource.blob===blob?resource.url:'';
}

function isMp3MediaFile(file:File){
  return file.type==='audio/mpeg'||file.name.toLowerCase().endsWith('.mp3');
}

function FailedUploadAudioPlayer({uploadId,file}:{uploadId:string;file:File}){
  const audioUrl=useBlobUrl(file);
  if(!audioUrl)return null;
  return <audio className="audio-preview" controls preload="metadata" src={audioUrl} aria-label={`Preview ${file.name}`} data-testid={`audio-preview-failed-media-${uploadId}`}/>;
}

function FailedUploadAudioPreview({uploadId,file}:{uploadId:string;file:File}){
  const [isOpen,setIsOpen]=useState(false);
  return <div className="failed-upload-preview">
    <button type="button" className="button button-ghost button-small" aria-expanded={isOpen} onClick={()=>setIsOpen(open=>!open)} data-testid={`button-preview-failed-media-${uploadId}`}>{isOpen?'Hide audio preview':'Preview audio'}</button>
    {isOpen&&<FailedUploadAudioPlayer uploadId={uploadId} file={file}/>}
  </div>;
}

function safeMediaStem(value:string){
  return value.replace(/[<>:"/\\|?*]/g,' ').replace(/\s+/g,' ').trim().slice(0,120)||'Untitled song';
}

const LAYER_COLORS=['#b55d4d','#367a67','#5965a7','#ad7c24','#8d5e9e','#237c91','#b24d75','#677b37','#bd6234','#4e71a1','#8b6b43','#587f70'];
function layerColorFor(id:string){
  let hash=0;
  for(let index=0;index<id.length;index++)hash=(hash*31+id.charCodeAt(index))>>>0;
  return LAYER_COLORS[hash%LAYER_COLORS.length];
}

async function songDuration(song:SongProject){
  const audio=song.mixedAudio??song.audio??song.sourceAudio;
  if(audio)return getAudioDuration(audio);
  if(song.video)return getVideoDuration(song.video);
  throw new Error(`Could not read the duration for ${song.title}.`);
}

function formatStorageBytes(bytes:number){
  if(bytes<1024)return `${Math.round(bytes)} B`;
  const units=['KB','MB','GB','TB'];
  let value=bytes/1024;
  let unit=0;
  while(value>=1024&&unit<units.length-1){value/=1024;unit++;}
  return `${new Intl.NumberFormat(undefined,{maximumFractionDigits:1}).format(value)} ${units[unit]}`;
}

function failedUploadDuplicateLabel(upload:{id:string;file:File},uploads:{id:string;file:File}[]){
  const duplicates=uploads.filter(candidate=>
    candidate.file.name===upload.file.name
    &&candidate.file.size===upload.file.size
    &&candidate.file.type===upload.file.type);
  if(duplicates.length<2)return '';
  const position=duplicates.findIndex(candidate=>candidate.id===upload.id)+1;
  return `, matching upload ${position} of ${duplicates.length}`;
}

function isUploadableMediaFile(file:File){
  const isMp3=file.type==='audio/mpeg'||file.name.toLowerCase().endsWith('.mp3');
  const isMp4=file.type==='video/mp4'||file.name.toLowerCase().endsWith('.mp4');
  return (isMp3&&file.size<=50*1024*1024)||(isMp4&&file.size<MAX_SUNO_VIDEO_BYTES);
}

function downloadBlobFromClick(blob:Blob,filename:string){
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download=filename;
  link.style.display='none';
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),60_000);
}

export default function ContentStudio({notify,estimateStorage=estimateBrowserStorage,renderMix=mixAudioLayers,renderVideo=createVideoMontageMp4,detectCuts=detectVideoSceneCuts,renderCover=createCoverMp4,renderCoverFrame=createCoverTitleCard,extractAudio=extractAudioFromVideo}:{notify:(message:string)=>void;estimateStorage?:()=>Promise<BrowserStorageEstimate|null>;renderMix?:typeof mixAudioLayers;renderVideo?:typeof createVideoMontageMp4;detectCuts?:typeof detectVideoSceneCuts;renderCover?:typeof createCoverMp4;renderCoverFrame?:typeof createCoverTitleCard;extractAudio?:typeof extractAudioFromVideo}){
  const [content,setContent]=useState<ContentWorkspace>(emptyContent);
  const [instrumentalId,setInstrumentalId]=useState('');
  const [soundbiteIds,setSoundbiteIds]=useState<string[]>([]);
  const [layerStartSeconds,setLayerStartSeconds]=useState<Record<string,number>>({});
  const [soundbiteTrimStartSeconds,setSoundbiteTrimStartSeconds]=useState<Record<string,number>>({});
  const [soundbiteTrimEndSeconds,setSoundbiteTrimEndSeconds]=useState<Record<string,number>>({});
  const [soundbiteDurations,setSoundbiteDurations]=useState<Record<string,number>>({});
  const [soundbiteDurationErrors,setSoundbiteDurationErrors]=useState<Record<string,string>>({});
  const [trackTypeFilter,setTrackTypeFilter]=useState<TrackTypeFilter>('all');
  const [trackSizeSort,setTrackSizeSort]=useState<TrackSizeSort>('recent');
  const [instrumentalVolume,setInstrumentalVolume]=useState(0.45);
  const [soundbiteVolumes,setSoundbiteVolumes]=useState<Record<string,number>>({});
  const [mixerDraftReady,setMixerDraftReady]=useState(false);
  const [mixerDraftError,setMixerDraftError]=useState('');
  const mixerConfigurationKey=JSON.stringify({
    instrumentalId,
    soundbiteIds,
    startSeconds:soundbiteIds.map(id=>layerStartSeconds[id]??0),
    trimStartSeconds:soundbiteIds.map(id=>soundbiteTrimStartSeconds[id]??0),
    trimEndSeconds:soundbiteIds.map(id=>soundbiteTrimEndSeconds[id]??0),
    soundbiteVolumes:soundbiteIds.map(id=>soundbiteVolumes[id]??0.8),
    instrumentalVolume,
  });
  const mixerConfigurationKeyRef=useRef(mixerConfigurationKey);
  mixerConfigurationKeyRef.current=mixerConfigurationKey;
  const [layeredMixPreview,setLayeredMixPreview]=useState<{
    blob:Blob;
    filename:string;
    configurationKey:string;
    instrumentalId:string;
    instrumentalTitle:string;
    soundbiteIds:string[];
    soundbiteTitles:string[];
    startSeconds:number[];
    trimStartSeconds:number[];
    trimEndSeconds:number[];
    soundbiteVolumes:number[];
    instrumentalVolume:number;
    soundbiteVolume:number;
    saved:boolean;
  }|null>(null);
  const currentLayeredMixPreview=layeredMixPreview?.configurationKey===mixerConfigurationKey?layeredMixPreview:null;
  const mixPreviewRef=useRef<LayeredMixPreviewHandle|null>(null);
  const auditionAudioRefs=useRef(new Map<string,HTMLAudioElement>());
  const [auditioningSoundbiteId,setAuditioningSoundbiteId]=useState('');
  const registerAuditionAudio=useCallback((id:string,audio:HTMLAudioElement|null)=>{
    if(audio)auditionAudioRefs.current.set(id,audio);
    else auditionAudioRefs.current.delete(id);
  },[]);
  const startSoundbiteAudition=useCallback((id:string)=>{
    for(const [otherId,audio] of auditionAudioRefs.current){
      if(otherId!==id)audio.pause();
    }
    setAuditioningSoundbiteId(id);
  },[]);
  const stopSoundbiteAudition=useCallback((id:string)=>{
    setAuditioningSoundbiteId(current=>current===id?'':current);
  },[]);
  const [instrumentalDuration,setInstrumentalDuration]=useState<number|null>(null);
  const [instrumentalDurationError,setInstrumentalDurationError]=useState('');
  const [archiveSoundbitesAfterMix,setArchiveSoundbitesAfterMix]=useState(true);
  const [videoSequence,setVideoSequence]=useState<VideoSequenceSelection[]>([]);
  const videoClipIds=useMemo(()=>[...new Set(videoSequence.map(segment=>segment.clipId))],[videoSequence]);
  const [videoAudioMode,setVideoAudioMode]=useState<VideoAudioMode>('silent');
  const [videoSoundtrackId,setVideoSoundtrackId]=useState('');
  const [videoClipVolume,setVideoClipVolume]=useState(0.8);
  const [videoSoundtrackVolume,setVideoSoundtrackVolume]=useState(0.35);
  const [videoTitle,setVideoTitle]=useState('Video montage');
  const [layerMixFeedback,setLayerMixFeedback]=useState<{kind:'success'|'error';text:string}|null>(null);
  const [archivedOpen,setArchivedOpen]=useState(false);
  const [error,setError]=useState('');
  const [processingId,setProcessingId]=useState<string|null>(null);
  const [playlistSaving,setPlaylistSaving]=useState(false);
  const [deletingSongId,setDeletingSongId]=useState<string|null>(null);
  const [processingStatus,setProcessingStatus]=useState<{message:string;percentage:number|null}>({message:'',percentage:null});
  const [dropActive,setDropActive]=useState(false);
  const [openTrackGroups,setOpenTrackGroups]=useState<Record<string,boolean>>({});
  const mixerDraftSaveAttemptRef=useRef(0);
  const playlistSavingRef=useRef(false);
  const failedUploads=useSyncExternalStore(subscribeToFailedMediaUploads,getFailedMediaUploads, getFailedMediaUploads);
  const [selectedFailedUploadIds,setSelectedFailedUploadIds]=useState<string[]>([]);
  const [dismissedUploadForUndo,setDismissedUploadForUndo]=useState<{upload:{id:string;file:File;song:SongProject;error?:string};wasSelected:boolean}|null>(null);
  const dismissedUploadTimerRef=useRef<number|null>(null);
  const notifyRef=useRef(notify);
  notifyRef.current=notify;
  const [retryingUploadId,setRetryingUploadId]=useState<string|null>(null);
  const [retryingSelectedUploads,setRetryingSelectedUploads]=useState(false);
  const [checkingStorageEstimate,setCheckingStorageEstimate]=useState(false);
  const [storageWarning,setStorageWarning]=useState<{sizeBytes:number;remainingBytes:number;proceed:()=>Promise<void>;refreshed?:boolean}|null>(null);
  const [pendingMediaSelectionCount,setPendingMediaSelectionCount]=useState(0);
  const pendingMediaSelectionsRef=useRef<File[][]>([]);
  const drainingMediaSelectionsRef=useRef(false);
  const activeSongs=useMemo(()=>content.songs.filter(song=>song.archived!==true),[content.songs]);
  const archivedSongs=useMemo(()=>content.songs.filter(song=>song.archived===true),[content.songs]);
  const sortedActiveSongs=useMemo(()=>trackSizeSort==='recent'?activeSongs:sortSongsByMediaSize(activeSongs,trackSizeSort),[activeSongs,trackSizeSort]);
  const sortedArchivedSongs=useMemo(()=>trackSizeSort==='recent'?archivedSongs:sortSongsByMediaSize(archivedSongs,trackSizeSort),[archivedSongs,trackSizeSort]);
  const trackTypeCounts=useMemo(()=>({
    all:activeSongs.length,
    instrumental:activeSongs.filter(song=>song.trackType==='instrumental').length,
    soundbite:activeSongs.filter(song=>song.trackType==='soundbite').length,
    'authored-song':activeSongs.filter(song=>song.trackType==='authored-song').length,
    uncategorized:activeSongs.filter(song=>!song.trackType).length,
  }),[activeSongs]);
  const visibleActiveSongs=useMemo(()=>activeSongs.filter(song=>{
    if(trackTypeFilter==='all')return true;
    if(trackTypeFilter==='uncategorized')return !song.trackType;
    return song.trackType===trackTypeFilter;
  }),[activeSongs,trackTypeFilter]);
  const retryingUploadRef=useRef<string|null>(null);
  const storageCheckRef=useRef(false);
  const storageCheckPromiseRef=useRef<Promise<void>|null>(null);
  const storageWarningRef=useRef(false);
  const drainMediaSelectionsRef=useRef<()=>void>(()=>{});
  useEffect(()=>()=>{if(dismissedUploadTimerRef.current!==null)window.clearTimeout(dismissedUploadTimerRef.current);},[]);
  useEffect(()=>{
    let active=true;
    void loadFailedMediaUploads().catch(()=>{
      if(active)notifyRef.current('Saved MP4 retries could not be loaded from this browser.');
    });
    return()=>{active=false;};
  },[]);
  const albumGroups=useMemo(()=>{
    const groups=new Map<string,{key:string;name:string|null;songs:SongProject[]}>();
    for(const song of sortedActiveSongs.filter(song=>{
      if(trackTypeFilter==='all')return true;
      if(trackTypeFilter==='uncategorized')return !song.trackType;
      return song.trackType===trackTypeFilter;
    })){
      const name=song.album?.trim()||null;
      const key=name?`album:${name.toLocaleLowerCase()}`:'unfiled';
      const group=groups.get(key)??{key,name,songs:[]};
      group.songs.push(song);
      groups.set(key,group);
    }
    return [...groups.values()].sort((a,b)=>{
      if(a.name===null)return -1;
      if(b.name===null)return 1;
      return a.name.localeCompare(b.name,undefined,{sensitivity:'base'});
    });
  },[sortedActiveSongs,trackTypeFilter]);
  const albumNames=useMemo(()=>[...new Set(activeSongs.flatMap(song=>song.album?.trim()?[song.album.trim()]:[]))].sort((a,b)=>a.localeCompare(b,undefined,{sensitivity:'base'})),[activeSongs]);
  const playlist=useMemo(()=>sortPlaylistSongs(content.songs),[content.songs]);
  const mixableSongs=useMemo(()=>content.songs.filter(song=>Boolean(song.audio||song.mixedAudio||song.sourceAudio||song.video)).sort((a,b)=>a.title.localeCompare(b.title,undefined,{sensitivity:'base'})),[content.songs]);
  const instrumentalOptions=useMemo(()=>mixableSongs.filter(song=>!song.trackType||song.trackType==='instrumental'||song.id===instrumentalId),[mixableSongs,instrumentalId]);
  const soundbiteOptions=useMemo(()=>mixableSongs.filter(song=>song.id!==instrumentalId&&(!song.trackType||song.trackType==='soundbite'||soundbiteIds.includes(song.id))),[mixableSongs,instrumentalId,soundbiteIds]);
  const videoOptions=useMemo(()=>content.songs.filter(song=>Boolean(song.video)).sort((a,b)=>a.title.localeCompare(b.title,undefined,{sensitivity:'base'})),[content.songs]);
  const videoSoundtrackOptions=useMemo(()=>content.songs.filter(song=>Boolean(song.mixedAudio||song.audio||song.sourceAudio)).sort((a,b)=>a.title.localeCompare(b.title,undefined,{sensitivity:'base'})),[content.songs]);
  const instrumentalTrack=mixableSongs.find(song=>song.id===instrumentalId);
  const missingInstrumental=Boolean(instrumentalId)&&!instrumentalTrack;
  const missingSoundbiteIds=soundbiteIds.filter(id=>!mixableSongs.some(song=>song.id===id));
  const instrumentalPreviewBlob=instrumentalTrack?.mixedAudio??instrumentalTrack?.audio??instrumentalTrack?.sourceAudio??null;
  const previewLayers=useMemo(()=>soundbiteIds.flatMap(id=>{
    const song=mixableSongs.find(item=>item.id===id);
    const blob=song?.mixedAudio??song?.audio??song?.sourceAudio??song?.video;
    return song&&blob?[{id:song.id,title:song.title,blob,startSeconds:layerStartSeconds[id]??0,trimStartSeconds:soundbiteTrimStartSeconds[id]??0,trimEndSeconds:soundbiteTrimEndSeconds[id]??0,volume:soundbiteVolumes[id]??0.8} satisfies PreviewLayer]:[];
  }),[soundbiteIds,mixableSongs,layerStartSeconds,soundbiteTrimStartSeconds,soundbiteTrimEndSeconds,soundbiteVolumes]);

  useEffect(()=>{
    let active=true;
    setInstrumentalDuration(null);
    setInstrumentalDurationError('');
    if(!instrumentalTrack)return()=>{active=false;};
    void songDuration(instrumentalTrack).then(duration=>{
      if(active)setInstrumentalDuration(duration);
    }).catch(error=>{
      if(active)setInstrumentalDurationError(error instanceof Error?error.message:'Could not read the instrumental duration.');
    });
    return()=>{active=false;};
  },[instrumentalTrack]);

  useEffect(()=>{
    let active=true;
    const selected=new Set(soundbiteIds);
    setSoundbiteDurations(current=>Object.fromEntries(Object.entries(current).filter(([id])=>selected.has(id))));
    setSoundbiteDurationErrors(current=>Object.fromEntries(Object.entries(current).filter(([id])=>!selected.has(id))));
    const selectedSongs=soundbiteIds
      .map(id=>mixableSongs.find(song=>song.id===id))
      .filter((song):song is SongProject=>Boolean(song));
    void Promise.all(selectedSongs.map(async song=>{
      try{return {id:song.id,duration:await songDuration(song)};}
      catch(error){return {id:song.id,error:error instanceof Error?error.message:'Could not read this soundbite duration.'};}
    })).then(results=>{
      if(!active)return;
      const durations:Record<string,number>={};
      const errors:Record<string,string>={};
      for(const result of results){
        const duration='duration'in result?result.duration:undefined;
        if(typeof duration==='number')durations[result.id]=duration;
        else errors[result.id]='error'in result&&typeof result.error==='string'?result.error:'Could not read this soundbite duration.';
      }
      setSoundbiteDurations(current=>({...current,...durations}));
      setSoundbiteDurationErrors(current=>({...current,...errors}));
    });
    return()=>{active=false;};
  },[soundbiteIds,mixableSongs]);

  useEffect(()=>{
    if(instrumentalDuration===null)return;
    const max=Math.ceil(instrumentalDuration);
    setLayerStartSeconds(current=>{
      let changed=false;
      const next={...current};
      for(const id of soundbiteIds){
        const value=next[id]??0;
        if(value>max){next[id]=max;changed=true;}
      }
      return changed?next:current;
    });
  },[instrumentalDuration,soundbiteIds]);

  useEffect(()=>{
    let active=true;
    let latestRefresh=0;
    let initialLoad=true;
    const refreshSongs=async(change?:Parameters<typeof mergeSongSnapshots>[2])=>{
      const refreshId=++latestRefresh;
      try{
        if(initialLoad&&publicMixerMode){
          try{await contentRepository.ensureDefaultSongs();}catch{}
        }
        const refreshed=await contentRepository.load();
        if(!active||refreshId!==latestRefresh)return;
        setContent(current=>({...current,songs:mergeSongSnapshots(current.songs,refreshed.songs,change)}));
        if(initialLoad){
          try{
            const draft=await contentRepository.loadMixerDraft();
            if(active&&draft){
              setInstrumentalId(draft.instrumentalId);
              setSoundbiteIds(draft.soundbiteIds);
              setLayerStartSeconds(draft.layerStartSeconds);
              setSoundbiteTrimStartSeconds(draft.soundbiteTrimStartSeconds??{});
              setSoundbiteTrimEndSeconds(draft.soundbiteTrimEndSeconds??{});
              setInstrumentalVolume(draft.instrumentalVolume);
              setSoundbiteVolumes(draft.soundbiteVolumes??Object.fromEntries(draft.soundbiteIds.map(id=>[id,draft.soundbiteVolume])));
              setArchiveSoundbitesAfterMix(draft.archiveSoundbitesAfterMix);
              setVideoSequence(draft.videoSequence??(draft.videoClipIds??[]).map((clipId,index)=>({id:`legacy-video-${index}-${clipId}`,clipId,startSeconds:0,endSeconds:0})));
              setVideoAudioMode(draft.videoAudioMode??'silent');
              setVideoSoundtrackId(draft.videoSoundtrackId??'');
              setVideoClipVolume(draft.videoClipVolume??0.8);
              setVideoSoundtrackVolume(draft.videoSoundtrackVolume??0.35);
              setVideoTitle(draft.videoTitle??'Video montage');
            }
          }catch(e){
            if(active)setMixerDraftError(localSaveErrorMessage(e,'Could not load the saved mixer draft.'));
          }finally{
            if(active)setMixerDraftReady(true);
          }
        }
      }catch(e){
        if(active&&initialLoad)setError(e instanceof Error?e.message:'Could not open the content library.');
      }finally{
        if(active&&initialLoad)initialLoad=false;
      }
    };
    const unsubscribe=subscribeToSongChanges(change=>{void refreshSongs(change);});
    void refreshSongs();
    return()=>{active=false;unsubscribe();};
  },[]);

  useEffect(()=>{
    if(!mixerDraftReady)return;
    const attempt=++mixerDraftSaveAttemptRef.current;
    const draft:MixerDraft={
      instrumentalId,
      soundbiteIds,
      layerStartSeconds,
      soundbiteTrimStartSeconds:Object.fromEntries(soundbiteIds.map(id=>[id,soundbiteTrimStartSeconds[id]??0])),
      soundbiteTrimEndSeconds:Object.fromEntries(soundbiteIds.map(id=>[id,soundbiteTrimEndSeconds[id]??0])),
      soundbiteVolumes:Object.fromEntries(soundbiteIds.map(id=>[id,soundbiteVolumes[id]??0.8])),
      instrumentalVolume,
      soundbiteVolume:0.8,
      archiveSoundbitesAfterMix,
      videoClipIds,
      videoSequence,
      videoAudioMode,
      videoSoundtrackId,
      videoClipVolume,
      videoSoundtrackVolume,
      videoTitle,
    };
    void contentRepository.saveMixerDraft(draft).then(()=>{
      if(mixerDraftSaveAttemptRef.current===attempt)setMixerDraftError('');
    }).catch(e=>{
      if(mixerDraftSaveAttemptRef.current===attempt)setMixerDraftError(localSaveErrorMessage(e,'Could not save the mixer draft. Your source tracks are unchanged.'));
    });
  },[mixerDraftReady,instrumentalId,soundbiteIds,layerStartSeconds,soundbiteTrimStartSeconds,soundbiteTrimEndSeconds,soundbiteVolumes,instrumentalVolume,archiveSoundbitesAfterMix,videoClipIds,videoSequence,videoAudioMode,videoSoundtrackId,videoClipVolume,videoSoundtrackVolume,videoTitle]);

  useEffect(()=>{
    setLayeredMixPreview(current=>current&&current.configurationKey!==mixerConfigurationKey?null:current);
  },[mixerConfigurationKey]);

  const applySongToState=(song:SongProject)=>{
    setContent(current=>({...current,songs:mergeSongSnapshots(current.songs,[song])}));
  };
  const applySongsToState=(songs:SongProject[])=>{
    setContent(current=>({...current,songs:mergeSongSnapshots(current.songs,songs)}));
  };

  const saveSong=async(song:SongProject,onError?:(message:string)=>void)=>{
    const next={...song,updatedAt:nextSongUpdatedAt(song.updatedAt)};
    try{
      await contentRepository.saveSong(next);
      applySongToState(next);
      return true;
    }catch(e){
      const message=localSaveErrorMessage(e,'Could not save this item on this device. Your previously saved content is unchanged.');
      notify(message);
      onError?.(message);
      return false;
    }
  };

  const savePlaylistOrder=async(songs:SongProject[])=>{
    if(playlistSavingRef.current)return false;
    playlistSavingRef.current=true;
    setPlaylistSaving(true);
    try{
      const updated=await contentRepository.saveSongs(songs.map((song,index)=>({...song,inPlaylist:true,playlistOrder:index})));
      applySongsToState(updated);
      return true;
    }catch(error){
      notify(localSaveErrorMessage(error,'Could not save the workout playlist order. Your previous order is unchanged.'));
      return false;
    }finally{
      playlistSavingRef.current=false;
      setPlaylistSaving(false);
    }
  };

  const movePlaylistTrack=async(songId:string,direction:-1|1)=>{
    const index=playlist.findIndex(song=>song.id===songId);
    const target=index+direction;
    if(index<0||target<0||target>=playlist.length)return;
    const reordered=[...playlist];
    [reordered[index],reordered[target]]=[reordered[target],reordered[index]];
    await savePlaylistOrder(reordered);
  };

  const continueAfterStorageWarning=async(warning:{sizeBytes:number;remainingBytes:number;proceed:()=>Promise<void>;refreshed?:boolean})=>{
    storageCheckRef.current=true;
    setCheckingStorageEstimate(true);
    try{
      let estimate:BrowserStorageEstimate|null=null;
      try{estimate=await estimateStorage();}catch{/* An unavailable estimate must not block an upload. */}
      if(estimate){
        const remainingBytes=estimatedRemainingBrowserStorage(estimate);
        if(remainingBytes!==warning.remainingBytes&&warning.sizeBytes>remainingBytes){
          storageWarningRef.current=true;
          setStorageWarning({...warning,remainingBytes,refreshed:true});
          return;
        }
      }
      await warning.proceed();
    }finally{
      storageCheckRef.current=false;
      setCheckingStorageEstimate(false);
      drainMediaSelectionsRef.current();
    }
  };

  const checkStorageBeforeUpload=(files:File[],proceed:()=>Promise<void>):Promise<void>=>{
    if(storageCheckRef.current||storageWarningRef.current)return Promise.resolve();
    const uploadableFiles=files.filter(isUploadableMediaFile);
    const sizeBytes=uploadableFiles.reduce((total,file)=>total+file.size,0);
    if(sizeBytes===0)return proceed();
    storageCheckRef.current=true;
    setCheckingStorageEstimate(true);
    const task=(async()=>{
      try{
        let estimate:BrowserStorageEstimate|null=null;
        try{estimate=await estimateStorage();}catch{/* An unavailable estimate must not block an upload. */}
        if(estimate){
          const remainingBytes=estimatedRemainingBrowserStorage(estimate);
          if(sizeBytes>remainingBytes){
            storageWarningRef.current=true;
            setStorageWarning({sizeBytes,remainingBytes,proceed});
            return;
          }
        }
        await proceed();
      }finally{
        storageCheckRef.current=false;
        setCheckingStorageEstimate(false);
        drainMediaSelectionsRef.current();
      }
    })();
    storageCheckPromiseRef.current=task;
    void task.catch(()=>{}).finally(()=>{if(storageCheckPromiseRef.current===task)storageCheckPromiseRef.current=null;});
    return task;
  };

  const waitForStorageCheckIdle=async()=>{
    while(storageCheckRef.current){
      const active=storageCheckPromiseRef.current;
      if(active){try{await active;}catch{/* A failed storage check still releases the lock. */}}
      else{await new Promise(resolve=>setTimeout(resolve,0));}
    }
  };

  const ensureAudio=async(song:SongProject):Promise<Blob>=>{
    const audio=song.mixedAudio??song.audio??song.sourceAudio;
    if(audio)return audio;
    if(!song.video)throw new Error(`${song.title} has no audio to mix.`);
    const videoFile=new File([song.video],song.videoName||'source.mp4',{type:'video/mp4'});
    const extracted=await extractAudio(videoFile);
    const saved=await saveSong({...song,sourceAudio:extracted,sourceAudioName:`${safeMediaStem(song.title)}-audio.mp3`});
    if(!saved)throw new Error(`Could not save extracted audio for ${song.title}.`);
    return extracted;
  };

  const prepareInstrumentalPreview=async()=>{
    if(!instrumentalTrack)return;
    setProcessingId('instrumental-preview');
    try{await ensureAudio(instrumentalTrack);}
    catch(e){setLayerMixFeedback({kind:'error',text:e instanceof Error?e.message:'Could not prepare the instrumental preview.'});}
    finally{setProcessingId(null);}
  };

  const extractMp3FromVideo=async(song:SongProject)=>{
    if(!song.video){notify('This track has no MP4 to extract from.');return;}
    if(song.mixedAudio||song.audio||song.sourceAudio){notify('MP3 audio is already available on this track.');return;}
    setProcessingId(song.id);
    try{
      await ensureAudio(song);
      notify(`MP3 extracted from ${song.title}. Use Download MP3 on this track.`);
    }catch(e){notify(e instanceof Error?e.message:'Could not extract audio from this MP4.');}
    finally{setProcessingId(null);}
  };

  const uploadMediaFile=async(file:File,song:SongProject,uploadId:string)=>{
    const isMp3=isMp3MediaFile(file);
    const isMp4=file.type==='video/mp4'||file.name.toLowerCase().endsWith('.mp4');
    if(!isMp3&&!isMp4){notify('Skipped a file that was not MP3 or MP4.');return false;}
    if(isMp3?file.size>50*1024*1024:file.size>=MAX_SUNO_VIDEO_BYTES){notify(isMp3?'Skipped an MP3 over 50 MiB.':'Skipped an MP4 at or over 20 MB.');return false;}
    const keepForRetry=async(error:string)=>{
      const stored=await keepFailedMediaUpload({id:uploadId,file,song,error});
      if(isMp4&&!stored)notify('This MP4 remains available until you leave this page, but its retry file could not be saved for a reload.');
    };
    const clearRetry=async()=>{
      const removed=await removeFailedMediaUpload(uploadId);
      if(!removed)notify('The media was saved, but its old retry entry could not be removed from this browser.');
      setSelectedFailedUploadIds(current=>current.filter(id=>id!==uploadId));
    };
    if(isMp3){
      song.audio=file;
      song.audioName=file.name;
      let saveError:string|undefined;
      if(!await saveSong(song,message=>{saveError=message;})){
        await keepForRetry(saveError??'Could not save this MP3. Your previously saved content is unchanged.');
        return false;
      }
      await clearRetry();
      notify('MP3 added. Select it by name in the mixer, or label, file, publish, or add it to your playlist.');
      return true;
    }
    try{
      const saved=await contentRepository.saveSunoVideo(song,file);
      applySongToState(saved);
      await clearRetry();
      notify('MP4 added. Select its audio by name in the mixer, or label, file, or publish it.');
      return true;
    }catch(e){
      const message=localSaveErrorMessage(e,'Could not save this MP4. Your previously saved content is unchanged.');
      await keepForRetry(message);
      notify(message);
      return false;
    }
  };

  const saveSelectedMedia=async(files:File[])=>{
    let added=0;
    for(const file of files){
      const song=newSongProject();
      song.title=file.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim()||'Untitled track';
      if(await uploadMediaFile(file,song,crypto.randomUUID()))added++;
    }
    if(files.length>1)notify(`${added} of ${files.length} media items added.`);
  };

  const updatePendingMediaSelectionCount=()=>{
    setPendingMediaSelectionCount(pendingMediaSelectionsRef.current.reduce((total,files)=>total+files.length,0));
  };

  const drainPendingMediaSelections=async()=>{
    if(drainingMediaSelectionsRef.current||storageCheckRef.current||storageWarningRef.current)return;
    const next=pendingMediaSelectionsRef.current.shift();
    if(!next)return;
    updatePendingMediaSelectionCount();
    drainingMediaSelectionsRef.current=true;
    try{
      await checkStorageBeforeUpload(next,()=>saveSelectedMedia(next));
    }finally{
      drainingMediaSelectionsRef.current=false;
      if(!storageCheckRef.current&&!storageWarningRef.current)void drainPendingMediaSelections();
    }
  };
  drainMediaSelectionsRef.current=()=>{void drainPendingMediaSelections();};

  const addMedia=async(files?:FileList|null)=>{
    if(!files?.length)return;
    const selected=Array.from(files);
    if(storageCheckRef.current||storageWarningRef.current||drainingMediaSelectionsRef.current){
      pendingMediaSelectionsRef.current.push(selected);
      updatePendingMediaSelectionCount();
      return;
    }
    await checkStorageBeforeUpload(selected,()=>saveSelectedMedia(selected));
  };

  const performRetry=async(upload:{id:string;file:File;song:SongProject})=>{
    if(retryingUploadRef.current!==null)return;
    retryingUploadRef.current=upload.id;
    setRetryingUploadId(upload.id);
    try{await uploadMediaFile(upload.file,upload.song,upload.id);}
    finally{
      retryingUploadRef.current=null;
      setRetryingUploadId(current=>current===upload.id?null:current);
    }
  };

  const retryUpload=async(upload:{id:string;file:File;song:SongProject})=>{
    if(retryingUploadRef.current!==null||retryingSelectedUploads)return;
    // An MP4 failure publishes its retry row before its IndexedDB retry record finishes saving.
    // Wait for that in-flight storage check rather than silently dropping the user's retry tap.
    await waitForStorageCheckIdle();
    if(retryingUploadRef.current!==null||retryingSelectedUploads||storageWarningRef.current)return;
    await checkStorageBeforeUpload([upload.file],()=>performRetry(upload));
  };

  const toggleFailedUploadSelection=(uploadId:string,selected:boolean)=>{
    setSelectedFailedUploadIds(current=>selected
      ?current.includes(uploadId)?current:[...current,uploadId]
      :current.filter(id=>id!==uploadId));
  };

  const retrySelectedUploads=async()=>{
    if(retryingUploadRef.current!==null||retryingSelectedUploads||storageCheckRef.current||storageWarningRef.current)return;
    const uploads=failedUploads.filter(upload=>selectedFailedUploadIds.includes(upload.id));
    if(uploads.length===0)return;
    retryingUploadRef.current='__selected__';
    setRetryingSelectedUploads(true);
    await waitForStorageCheckIdle();
    if(storageWarningRef.current){
      retryingUploadRef.current=null;
      setRetryingSelectedUploads(false);
      return;
    }
    await checkStorageBeforeUpload(uploads.map(upload=>upload.file),async()=>{
      try{
        for(const upload of uploads){
          setRetryingUploadId(upload.id);
          await uploadMediaFile(upload.file,upload.song,upload.id);
          setRetryingUploadId(null);
        }
      }finally{
        retryingUploadRef.current=null;
        setRetryingUploadId(null);
        setRetryingSelectedUploads(false);
      }
    });
  };

  const dismissFailedUpload=async(uploadId:string)=>{
    if(retryingUploadRef.current===uploadId||retryingSelectedUploads)return;
    const upload=failedUploads.find(item=>item.id===uploadId);
    if(!upload)return;
    const wasSelected=selectedFailedUploadIds.includes(uploadId);
    const removed=await removeFailedMediaUpload(uploadId);
    if(!removed)notify('The upload was dismissed, but its saved retry entry could not be removed from this browser.');
    setSelectedFailedUploadIds(current=>current.filter(id=>id!==uploadId));
    setDismissedUploadForUndo({upload,wasSelected});
    if(dismissedUploadTimerRef.current!==null)window.clearTimeout(dismissedUploadTimerRef.current);
    dismissedUploadTimerRef.current=window.setTimeout(()=>{
      dismissedUploadTimerRef.current=null;
      setDismissedUploadForUndo(current=>current?.upload.id===uploadId?null:current);
    },8000);
  };

  const undoDismissedUpload=async()=>{
    if(!dismissedUploadForUndo)return;
    if(dismissedUploadTimerRef.current!==null)window.clearTimeout(dismissedUploadTimerRef.current);
    dismissedUploadTimerRef.current=null;
    const stored=await keepFailedMediaUpload(dismissedUploadForUndo.upload);
    if(!stored)notify('The upload was restored for this page, but could not be saved for a reload.');
    if(dismissedUploadForUndo.wasSelected){
      setSelectedFailedUploadIds(current=>current.includes(dismissedUploadForUndo.upload.id)
        ?current
        :[...current,dismissedUploadForUndo.upload.id]);
    }
    setDismissedUploadForUndo(null);
  };

  const previewLayeredMix=async()=>{
    const configurationKey=mixerConfigurationKey;
    const instrumental=mixableSongs.find(song=>song.id===instrumentalId);
    const soundbites=soundbiteIds.map(id=>mixableSongs.find(song=>song.id===id)).filter((song):song is SongProject=>Boolean(song));
    if(!instrumental){setLayerMixFeedback({kind:'error',text:'Choose an instrumental track by name.'});return;}
    if(soundbites.length===0){setLayerMixFeedback({kind:'error',text:'Choose at least one soundbite by name.'});return;}
    if(soundbites.length>MAX_SOUND_BITE_LAYERS){setLayerMixFeedback({kind:'error',text:`Choose no more than ${MAX_SOUND_BITE_LAYERS} soundbites at once.`});return;}
    if(soundbites.some(song=>song.id===instrumental.id)){setLayerMixFeedback({kind:'error',text:'Choose different tracks for the instrumental and soundbites.'});return;}
    if(soundbites.some(song=>!Number.isFinite(soundbiteDurations[song.id]))){
      setLayerMixFeedback({kind:'error',text:'Wait for each soundbite duration to load before creating the mix.'});
      return;
    }
    setLayerMixFeedback(null);
    setLayeredMixPreview(null);
    mixPreviewRef.current?.stop();
    setProcessingId('layered-mix-preview');
    try{
      const startSeconds=soundbites.map(song=>Math.max(0,Math.min(Math.ceil(instrumentalDuration??0),layerStartSeconds[song.id]??0)));
      const trims=soundbites.map(song=>resolveSoundbiteTrim(soundbiteDurations[song.id],soundbiteTrimStartSeconds[song.id]??0,soundbiteTrimEndSeconds[song.id]??0));
      const trimStartSeconds=trims.map(trim=>trim.start);
      const trimEndSeconds=trims.map((trim,index)=>(soundbiteTrimEndSeconds[soundbites[index].id]??0)>0?trim.end:0);
      if(trimEndSeconds.some((end,index)=>end>0&&end<=trimStartSeconds[index])){
        setLayerMixFeedback({kind:'error',text:'Each soundbite’s trim-out point must be after its trim-in point.'});
        return;
      }
      const clipVolumes=soundbites.map(song=>soundbiteVolumes[song.id]??0.8);
      const [instrumentalAudio,...soundbiteAudio]=await Promise.all([
        ensureAudio(instrumental),
        ...soundbites.map(song=>ensureAudio(song)),
      ]);
      const audio=await renderMix(instrumentalAudio,soundbiteAudio,{instrumentalVolume,soundbiteVolume:0.8,soundbiteVolumes:clipVolumes,soundbiteStartSeconds:startSeconds,soundbiteTrimStartSeconds:trimStartSeconds,soundbiteTrimEndSeconds:trimEndSeconds});
      if(configurationKey!==mixerConfigurationKeyRef.current){
        setLayerMixFeedback({kind:'error',text:'The mixer changed while this preview was rendering. Create a new preview to use the latest settings.'});
        return;
      }
      const title=`${safeMediaStem(instrumental.title)} + ${soundbites.length} soundbites`;
      setLayeredMixPreview({
        blob:audio,
        filename:`${safeMediaStem(title)}.mp3`,
        configurationKey,
        instrumentalId:instrumental.id,
        instrumentalTitle:instrumental.title,
        soundbiteIds:soundbites.map(song=>song.id),
        soundbiteTitles:soundbites.map(song=>song.title),
        startSeconds,
        trimStartSeconds,
        trimEndSeconds,
        soundbiteVolumes:clipVolumes,
        instrumentalVolume,
        soundbiteVolume:clipVolumes.length?Number((clipVolumes.reduce((sum,volume)=>sum+volume,0)/clipVolumes.length).toFixed(2)):0.8,
        saved:false,
      });
      setLayerMixFeedback({kind:'success',text:'Temporary full-track preview is ready. Play it below; it has not been saved or added to your workout playlist. Adjust the mix and preview again, or save it when you are ready.'});
    }catch(e){setLayerMixFeedback({kind:'error',text:localSaveErrorMessage(e,'Could not create a temporary layered preview. Your original tracks are unchanged.')});}
    finally{setProcessingId(null);}
  };

  const saveLayeredMix=async()=>{
    const preview=currentLayeredMixPreview;
    if(!preview||preview.saved)return;
    setLayerMixFeedback(null);
    mixPreviewRef.current?.stop();
    setProcessingId('layered-mix-save');
    try{
      const output=newSongProject();
      output.title=`${safeMediaStem(preview.instrumentalTitle)} + ${preview.soundbiteIds.length} soundbites`;
      output.trackType='authored-song';
      output.audio=preview.blob;
      output.audioName=preview.filename;
      output.mixInstructions=`Instrumental starts at 0:00. ${preview.soundbiteTitles.map((title,index)=>{
        const start=preview.trimStartSeconds[index];
        const end=preview.trimEndSeconds[index];
        const section=start===0&&end===0?'uses the full clip':`uses ${formatAudioTrimTime(start)}–${end>0?formatAudioTrimTime(end):'the natural end'}`;
        return `${title} ${section}, starts over the instrumental at ${formatAudioDuration(preview.startSeconds[index])}, and is at ${Math.round(preview.soundbiteVolumes[index]*100)}% level`;
      }).join('; ')}.`;
      output.mixLayerBaseId=preview.instrumentalId;
      output.mixLayerBaseTitle=preview.instrumentalTitle;
      output.mixLayerSourceIds=preview.soundbiteIds;
      output.mixLayerSourceTitles=preview.soundbiteTitles;
      output.mixLayerStartSeconds=preview.startSeconds;
      output.mixLayerTrimStartSeconds=preview.trimStartSeconds;
      output.mixLayerTrimEndSeconds=preview.trimEndSeconds;
      output.mixLayerVolumes=preview.soundbiteVolumes;
      output.mixInstrumentalVolume=preview.instrumentalVolume;
      output.mixSoundbiteVolume=preview.soundbiteVolume;
      output.mainVolume=preview.instrumentalVolume;
      output.sourceVolume=preview.soundbiteVolume;
      const sourceUpdates:SongProject[]=[];
      if(archiveSoundbitesAfterMix){
        const latestSongs=(await contentRepository.load()).songs;
        const latestById=new Map(latestSongs.map(song=>[song.id,song]));
        for(const id of preview.soundbiteIds){
          const latest=latestById.get(id);
          if(!latest)throw new Error('A selected soundbite is no longer in your library. Your preview is still available; select the soundbite again before saving.');
          sourceUpdates.push({...latest,archived:true});
        }
      }
      const savedSongs=await contentRepository.saveSongs([output,...sourceUpdates]);
      applySongsToState(savedSongs);
      setLayeredMixPreview(current=>current?.blob===preview.blob?{...current,saved:true}:current);
      setLayerMixFeedback({kind:'success',text:`Your mix is saved in Your tracks and was not added to the workout playlist. ${archiveSoundbitesAfterMix?'The original soundbites are archived and can be restored any time.':'Original soundbites remain in Your tracks.'}`});
    }catch(e){setLayerMixFeedback({kind:'error',text:localSaveErrorMessage(e,'Could not save the layered mix. Your original tracks are unchanged; your temporary preview is still available.')});}
    finally{setProcessingId(null);}
  };

  const createCoverMp4ForSong=async(song:SongProject,title:string,album:string,creator:string,cover:Blob,coverName:string,lyrics:string,includeLyrics:boolean):Promise<boolean>=>{
    if(song.video&&!song.coverVideo){notify('This track already has an MP4. Remove it before creating a cover video.');return false;}
    const audio=song.mixedAudio??song.audio??song.sourceAudio;
    if(!audio){notify('This track does not have MP3 audio to package.');return false;}
    const cleanTitle=title.trim();
    if(!cleanTitle){notify('Add a title before creating the MP4.');return false;}
    setProcessingId(song.id);
    setProcessingStatus({message:'Preparing cover image…',percentage:null});
    try{
      const cleanAlbum=album.trim();
      const cleanCreator=creator.trim();
      const coverFrame=await renderCoverFrame(cover,cleanTitle,cleanAlbum,cleanCreator,includeLyrics?lyrics:'');
      const video=await renderCover(audio,coverFrame,{title:cleanTitle,album:cleanAlbum,creator:cleanCreator},(stage:CoverMp4ProgressStage,percentage)=>{
        const messages:Record<CoverMp4ProgressStage,string>={
          preparing:'Preparing MP3 and cover…',
          duration:'Reading song duration…',
          loading:'Loading the local MP4 encoder…',
          staging:'Preparing files for encoding…',
          encoding:'Encoding the MP4 locally…',
        };
        setProcessingStatus({message:messages[stage],percentage:stage==='encoding'&&percentage!==undefined?percentage:null});
      });
      if(video.size>=MAX_SUNO_VIDEO_BYTES)throw new Error('The MP4 must be under 20 MB. Try a smaller cover image.');
      const videoName=`${safeMediaStem(cleanTitle)}.mp4`;
      setProcessingStatus({message:'Saving MP4 to this device…',percentage:null});
      const saved=await saveSong({...song,title:cleanTitle,album:cleanAlbum,creator:cleanCreator,lyrics,cover,coverName,video,videoName,coverVideo:true});
      if(!saved)return false;
      notify('Cover MP4 created and saved. Download it from this track when ready.');
      return true;
    }catch(e){
      notify(e instanceof Error?e.message:'Could not create this cover MP4.');
      return false;
    }finally{setProcessingId(null);setProcessingStatus({message:'',percentage:null});}
  };

  const createVideoMix=async()=>{
    const clips=videoSequence.map(segment=>({segment,song:videoOptions.find(song=>song.id===segment.clipId)})).filter((item):item is {segment:VideoSequenceSelection;song:SongProject&{video:Blob}}=>Boolean(item.song?.video));
    if(clips.length!==videoSequence.length){notify('A selected video is no longer in your library. Remove it or restore the source before exporting.');return;}
    if(clips.length===0){notify('Choose at least one MP4 clip or reviewed segment.');return;}
    const cleanTitle=videoTitle.trim();
    if(!cleanTitle){notify('Add a title for the new MP4.');return;}
    const usesSoundtrack=videoAudioMode==='soundtrack'||videoAudioMode==='blend';
    const soundtrack=usesSoundtrack?videoSoundtrackOptions.find(song=>song.id===videoSoundtrackId):undefined;
    const soundtrackAudio=soundtrack?.mixedAudio??soundtrack?.audio??soundtrack?.sourceAudio;
    if(usesSoundtrack&&!soundtrackAudio){notify('Choose an MP3 soundtrack before exporting.');return;}
    const uniqueClips=[...new Map(clips.map(({song})=>[song.id,song])).values()];
    const inputBytes=uniqueClips.reduce((sum,song)=>sum+(song.video?.size??0),soundtrackAudio?.size??0);
    if(inputBytes>MAX_VIDEO_MIX_INPUT_BYTES){notify('The selected videos and soundtrack exceed 80 MiB total. Use fewer or smaller source files.');return;}
    setProcessingId('video-mix');
    setProcessingStatus({message:'Preparing selected clips…',percentage:null});
    try{
      const video=await renderVideo(
        clips.map(({song,segment})=>({blob:song.video!,fileName:song.videoName||`${safeMediaStem(song.title)}.mp4`,sourceId:song.id,trimStartSeconds:segment.startSeconds,trimEndSeconds:segment.endSeconds})),
        {title:cleanTitle,audioMode:videoAudioMode,soundtrack:soundtrackAudio??undefined,clipVolume:videoClipVolume,soundtrackVolume:videoSoundtrackVolume},
        (stage:VideoMontageProgressStage,percentage)=>{
          const messages:Record<VideoMontageProgressStage,string>={
            preparing:'Reading video durations…',
            checking:'Checking clip sound…',
            loading:'Loading the local video encoder…',
            staging:'Preparing clips for encoding…',
            encoding:'Encoding the sequence locally…',
          };
          setProcessingStatus({message:messages[stage],percentage:stage==='encoding'&&percentage!==undefined?percentage:null});
        },
      );
      if(video.size>=MAX_SUNO_VIDEO_BYTES)throw new Error('The rendered MP4 is 20 MB or larger. Try fewer or shorter clips.');
      const output=newSongProject();
      output.title=cleanTitle;
      output.video=video;
      output.videoName=`${safeMediaStem(cleanTitle)}.mp4`;
      output.videoMixSourceIds=uniqueClips.map(song=>song.id);
      output.videoMixSourceTitles=uniqueClips.map(song=>song.title);
      output.videoMixAudioMode=videoAudioMode;
      if(videoAudioMode==='blend'){
        output.videoMixClipVolume=videoClipVolume;
        output.videoMixSoundtrackVolume=videoSoundtrackVolume;
      }
      const sequenceDescription=clips.map(({song,segment})=>`${song.title} (${segment.startSeconds===0&&segment.endSeconds===0?'full clip':`${formatAudioTrimTime(segment.startSeconds)}–${formatAudioTrimTime(segment.endSeconds)}`})`).join(' → ');
      const audioDescription=videoAudioMode==='silent'?'removed':videoAudioMode==='clips'?'original clip audio':videoAudioMode==='blend'?`original clip audio at ${Math.round(videoClipVolume*100)}% mixed with soundtrack at ${Math.round(videoSoundtrackVolume*100)}%`:'MP3 soundtrack';
      output.mixInstructions=`Video sequence with hard cuts: ${sequenceDescription}. Audio: ${audioDescription}.`;
      if(soundtrack&&soundtrackAudio){
        output.album=soundtrack.album??'';
        output.creator=soundtrack.creator??'';
        output.videoMixSoundtrackSourceId=soundtrack.id;
        output.sourceAudio=soundtrackAudio;
        output.sourceAudioName=soundtrack.mixedAudio? soundtrack.mixedAudioName : soundtrack.audio? soundtrack.audioName : soundtrack.sourceAudioName;
      }
      setProcessingStatus({message:'Saving the new MP4 to this device…',percentage:null});
      if(await saveSong(output))notify('Video sequence saved as a new track. The original clips were not changed.');
    }catch(e){
      notify(e instanceof Error?e.message:'Could not create the video sequence. Your original clips are unchanged.');
    }finally{setProcessingId(null);setProcessingStatus({message:'',percentage:null});}
  };

  const materializeStreamMedia=async(song:SongProject):Promise<SongProject|null>=>{
    if(!hasUnstoredStreamMedia(song))return song;
    setProcessingId(song.id);
    try{
      let next={...song};
      if(next.streamAudioUrl&&!next.audio&&!next.mixedAudio&&!next.sourceAudio){
        const audio=await fetchStreamBlob(next.streamAudioUrl,next.title||'track audio');
        next={...next,audio,audioName:next.audioName||`${safeMediaStem(next.title)}.mp3`};
      }
      if(next.streamVideoUrl&&!next.video){
        const video=await fetchStreamBlob(next.streamVideoUrl,next.title||'video');
        next={...next,video,videoName:next.videoName||`${safeMediaStem(next.title)}.mp4`};
      }
      // Once stored locally, clear stream URLs so removing a local copy later stays removed.
      next={...next,streamAudioUrl:next.audio?undefined:next.streamAudioUrl,streamVideoUrl:next.video?undefined:next.streamVideoUrl};
      const saved=await saveSong(next);
      return saved?next:null;
    }catch(error){
      notify(error instanceof Error?error.message:'Could not download this track to your device. Your existing tracks are unchanged.');
      return null;
    }finally{
      setProcessingId(null);
    }
  };
  const saveStreamTrackToDevice=async(song:SongProject)=>{
    if(processingId!==null)return;
    const local=await materializeStreamMedia(song);
    if(local)notify(`Saved ${song.title||'track'} to this device for offline mixing.`);
  };
  const extractMp3FromAnyVideo=async(song:SongProject)=>{
    const local=song.video?song:await materializeStreamMedia(song);
    if(local?.video)await extractMp3FromVideo(local);
  };
  const togglePlaylist=async(song:SongProject)=>{
    if(!song.inPlaylist&&(song.video||song.streamVideoUrl)&&!song.mixedAudio&&!song.audio&&!song.sourceAudio){
      setProcessingId(song.id);
      try{
        let source=song;
        if(!source.video){
          const blob=source.streamVideoUrl?await fetchStreamBlob(source.streamVideoUrl,source.title||'video'):null;
          if(!blob)throw new Error('Could not download this MP4.');
          source={...source,video:blob,streamVideoUrl:undefined};
        }
        const sourceVideo=source.video;
        if(!sourceVideo)throw new Error('This track has no MP4 to extract from.');
        const audio=await extractAudio(new File([sourceVideo],source.videoName||'source.mp4',{type:'video/mp4'}));
        const next={...source,sourceAudio:audio,sourceAudioName:`${safeMediaStem(song.title)}-audio.mp3`,inPlaylist:true};
        if(await savePlaylistOrder([...playlist.filter(track=>track.id!==song.id),next]))notify(`Audio extracted from ${song.title} and added to the workout playlist.`);
      }catch(error){
        const detail=error instanceof Error?error.message:'Could not extract audio from this MP4.';
        notify(`${detail} The original MP4 is unchanged and the track was not added to the workout playlist. Try adding it again.`);
      }
      finally{setProcessingId(null);}
      return;
    }
    if(song.inPlaylist){
      if(await saveSong({...song,inPlaylist:false}))notify('Removed from workout playlist.');
      return;
    }
    let trackToAdd=song;
    if(!song.audio&&!song.mixedAudio&&!song.sourceAudio&&song.streamAudioUrl){
      const local=await materializeStreamMedia(song);
      if(!local?.audio)return;
      trackToAdd=local;
    }
    if(await savePlaylistOrder([...playlist.filter(track=>track.id!==song.id),trackToAdd]))notify('Added to workout playlist.');
  };
  const togglePublish=async(song:SongProject)=>{
    let target=song;
    if(!song.published&&hasUnstoredStreamMedia(song)){
      const local=await materializeStreamMedia(song);
      if(!local)return;
      target=local;
    }
    if(await saveSong({...target,published:!target.published}))notify(target.published?'Removed from the content stream.':'Published to your local content stream.');
  };
  const setSongArchived=async(song:SongProject,archived:boolean)=>{
    if(await saveSong({...song,archived}))notify(archived?'Track moved to Archived.':'Track restored to Your tracks.');
  };
  const deleteTrack=async(song:SongProject)=>{
    if(processingId!==null||deletingSongId!==null)return;
    const dependentMixes=content.songs.filter(item=>item.id!==song.id&&(
      item.mixLayerBaseId===song.id
      ||item.mixLayerSourceIds?.includes(song.id)
      ||item.mixLeadSourceId===song.id
      ||item.mixBackgroundSourceId===song.id
      ||item.videoMixSourceIds?.includes(song.id)
      ||item.videoMixSoundtrackSourceId===song.id
    ));
    const mediaKinds=[
      song.audio||song.mixedAudio||song.sourceAudio?'MP3 audio':null,
      song.video?'MP4 video':null,
      song.cover?'cover art':null,
    ].filter((value):value is string=>value!==null);
    const placements=[
      song.album?`album “${song.album}”`:null,
      song.inPlaylist?'workout playlist':null,
      song.published?'local content stream':null,
    ].filter((value):value is string=>value!==null);
    const linkedMixNames=dependentMixes.slice(0,3).map(item=>item.title||'Untitled mix');
    const extraMixCount=dependentMixes.length-linkedMixNames.length;
    const mixNotice=dependentMixes.length
      ?`\n\nSaved mix${dependentMixes.length===1?'':'es'} ${linkedMixNames.map(name=>`“${name}”`).join(', ')}${extraMixCount>0?` and ${extraMixCount} more`:''} will remain, but lose this source track.`
      :'';
    const placementNotice=placements.length?` It will also be removed from its ${placements.join(', ')}.`:'';
    const mediaNotice=mediaKinds.length?` Its saved ${mediaKinds.join(', ')} will be deleted.`:'';
    if(!window.confirm(`Delete “${song.title||'Untitled track'}” permanently from this device?${mediaNotice}${placementNotice} This cannot be undone here.${mixNotice}`))return;
    setDeletingSongId(song.id);
    try{
      await contentRepository.removeSongs([song.id]);
      setContent(current=>({...current,songs:current.songs.filter(item=>item.id!==song.id)}));
      setInstrumentalId(current=>current===song.id?'':current);
      setSoundbiteIds(current=>current.filter(id=>id!==song.id));
      setVideoSequence(current=>current.filter(segment=>segment.clipId!==song.id));
      setVideoSoundtrackId(current=>current===song.id?'':current);
      const removeTrackSettings=(current:Record<string,number>)=>{
        if(!(song.id in current))return current;
        const next={...current};
        delete next[song.id];
        return next;
      };
      setLayerStartSeconds(removeTrackSettings);
      setSoundbiteTrimStartSeconds(removeTrackSettings);
      setSoundbiteTrimEndSeconds(removeTrackSettings);
      setSoundbiteVolumes(removeTrackSettings);
      setLayeredMixPreview(null);
      notify(`Deleted “${song.title||'Untitled track'}” from this device.`);
    }catch(error){
      notify(localSaveErrorMessage(error,'Could not delete this track. Your saved track is unchanged.'));
    }finally{setDeletingSongId(null);}
  };
  const removeVideo=async(song:SongProject)=>{
    if(!song.video)return;
    if(song.published&&!song.audio&&!song.mixedAudio&&!song.sourceAudio&&!window.confirm('Removing this video will also remove the item from the content stream. Continue?'))return;
    try{
      const updated=await contentRepository.removeVideo(song);
      applySongToState(updated);
      notify('MP4 removed.');
    }catch(e){notify(localSaveErrorMessage(e,'Could not remove this MP4. Your previously saved content is unchanged.'));}
  };
  const removeAudio=async(song:SongProject)=>{
    if(!song.audio&&!song.mixedAudio&&!song.sourceAudio)return;
    const playbackEffects=[
      song.inPlaylist?' It will also be removed from the workout playlist because that playlist needs saved audio.':null,
      song.published
        ?song.video?' Its published MP4 will remain in the content stream, but its separate audio player will be removed.': ' It will also be removed from the content stream because no playable media will remain.'
        :null,
    ].filter(Boolean).join('');
    if(!window.confirm(`Remove all saved audio files for “${song.title||'Untitled track'}” from this device? The track, title, lyrics, and organization details will stay.${playbackEffects} This cannot be undone here.`))return;
    try{
      const updated=await contentRepository.removeAudio(song);
      applySongToState(updated);
      notify('Saved audio files removed. The track details remain.');
    }catch(error){notify(localSaveErrorMessage(error,'Could not remove the saved audio. Your previously saved content is unchanged.'));}
  };
  const removeCover=async(song:SongProject)=>{
    if(!song.cover)return;
    const artworkEffects=[
      song.published?' Published content will no longer show this cover image.':null,
      song.inPlaylist?' The workout playlist will no longer show this cover image.':null,
    ].filter(Boolean).join('');
    if(!window.confirm(`Remove the cover image for “${song.title||'Untitled track'}” from this device? The track and its audio and video will stay.${artworkEffects} This cannot be undone here.`))return;
    try{
      const updated=await contentRepository.removeCover(song);
      applySongToState(updated);
      notify('Cover image removed. The track and its media remain.');
    }catch(error){notify(localSaveErrorMessage(error,'Could not remove the cover image. Your previously saved content is unchanged.'));}
  };

  return <main className="content">
    <p className="eyebrow">{publicMixerMode?'CODETRY / codetry.ca - offline-first':'Workout playlist · tracks'}</p>
    {publicMixerMode
      ?<div className="page-head"><div><h1>Content Studio.</h1><p className="page-intro">A cypherpunk, open-source mixer you can run on your phone or desktop with no server. It ships with my songs as removable defaults - add yours, remix, and export.</p><p className="search-hint">Your media stays on this device. Nothing is uploaded unless you choose to export it yourself.</p></div></div>
      :<div className="page-head"><div><h1>Content Studio.</h1><p className="page-intro">Layer soundbites over instrumentals or assemble saved MP4 clips into a new video sequence.</p><p className="search-hint">Media stays on this device and is included in workspace backups.</p></div><div className="inline-actions"><Link className="button button-ghost" href="/social-drafts">Social drafts</Link></div></div>}
    {error&&<div className="alert" role="alert">{error}</div>}
    <div className="content-workspace-layout">
      <section className="panel content-stream workout-playlist-panel" aria-label="Workout playlist">
        <WorkoutPlaylist playlist={playlist} saving={playlistSaving} onMove={movePlaylistTrack} onRemove={songId=>{const song=playlist.find(track=>track.id===songId);if(song)void togglePlaylist(song);}}/>
      </section>
      <section
        className={`panel content-stream media-library-panel${dropActive?' is-drop-active':''}`}
        aria-label="Media library and mixer"
        onDragOver={event=>{event.preventDefault();setDropActive(true);}}
        onDragLeave={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setDropActive(false);}}
        onDrop={event=>{event.preventDefault();setDropActive(false);void addMedia(event.dataTransfer.files);}}
      >
        <div className="list-head"><h2><Music2 size={17}/> Your tracks</h2><span className="row-meta">{activeSongs.length} active · {archivedSongs.length} archived</span></div>
        <label className="button button-primary upload-media-button"><Upload/>Upload MP3 or MP4<input className="file-input" type="file" multiple accept=".mp3,audio/mpeg,.mp4,video/mp4" onChange={e=>{void addMedia(e.target.files);e.currentTarget.value='';}} data-testid="input-media-upload"/></label>
        <div className="media-dropzone" data-testid="media-dropzone"><Upload size={15}/><span>{dropActive?'Drop files to add them':'Or drop MP3/MP4 files here'}</span></div>
        <p className="content-help">MP3 up to 50 MiB · MP4 under 20 MB. Drop several soundbites here, then select them by name below.</p>
        <p className="content-help" data-testid="text-upload-storage-caveat">Browser storage estimates are approximate and may be unavailable. A warning is only a guide; an upload can still fail when saved.</p>
        {checkingStorageEstimate&&<p className="row-meta" role="status" data-testid="status-upload-storage-check">Checking estimated browser storage…</p>}
        {pendingMediaSelectionCount>0&&<p className="row-meta" role="status" data-testid="status-queued-media-selections">{pendingMediaSelectionCount} additional {pendingMediaSelectionCount===1?'file is':'files are'} waiting to upload after the current storage check.</p>}
        {storageWarning&&<div className="modal-backdrop" role="presentation"><section className="modal" role="alertdialog" aria-modal="true" aria-labelledby="upload-storage-warning-title" data-testid="dialog-upload-storage-warning"><h2 id="upload-storage-warning-title">This upload may exceed available storage.</h2><p>{storageWarning.refreshed?'The estimate changed while this warning was open. ':''}The selected media totals {formatStorageBytes(storageWarning.sizeBytes)}, while this browser estimates about {formatStorageBytes(storageWarning.remainingBytes)} remaining. Estimates are approximate and may include data beyond CODETRY. The upload may still succeed or fail; if saving fails, your existing library stays unchanged and the upload remains retryable.</p><div className="modal-actions"><button className="button button-ghost" data-testid="button-cancel-storage-warning" onClick={()=>{storageWarningRef.current=false;setStorageWarning(null);if(retryingUploadRef.current==='__selected__'){retryingUploadRef.current=null;setRetryingUploadId(null);setRetryingSelectedUploads(false);}drainMediaSelectionsRef.current();}}>Cancel upload</button><button className="button button-primary" data-testid="button-continue-storage-warning" onClick={()=>{const pending=storageWarning;storageWarningRef.current=false;setStorageWarning(null);void continueAfterStorageWarning(pending);}}>Upload anyway</button></div></section></div>}
        {failedUploads.length>0&&<div className="alert" role="alert" data-testid="failed-media-uploads"><p>Your existing library items are unchanged. Choose files to retry:</p><button className="button button-primary button-small" disabled={selectedFailedUploadIds.length===0||retryingUploadId!==null||retryingSelectedUploads} onClick={()=>void retrySelectedUploads()} data-testid="button-retry-selected-media">{retryingSelectedUploads?'Retrying selected uploads…':`Retry selected (${failedUploads.filter(upload=>selectedFailedUploadIds.includes(upload.id)).length})`}</button>{failedUploads.map((upload,index)=><div className="inline-actions failed-upload-row" key={upload.id} data-testid={`failed-media-upload-${upload.id}`}><label className="failed-upload-selection"><input type="checkbox" checked={selectedFailedUploadIds.includes(upload.id)} disabled={retryingUploadId===upload.id||retryingSelectedUploads} onChange={event=>toggleFailedUploadSelection(upload.id,event.currentTarget.checked)} aria-label={`Select ${upload.file.name}, ${formatStorageBytes(upload.file.size)}, ${upload.file.type||'Media type unavailable'}${failedUploadDuplicateLabel(upload,failedUploads)} for batch retry`} data-testid={`checkbox-select-failed-media-${upload.id}`}/></label><span className="failed-upload-file"><span>{upload.file.name}</span><small className="failed-upload-details" data-testid={`failed-media-details-${upload.id}`}>{formatStorageBytes(upload.file.size)} · {upload.file.type||'Media type unavailable'}</small>{upload.error&&<small className="failed-upload-error" role="status" data-testid={`failed-media-error-${upload.id}`}>{upload.error}</small>}</span><button className="button button-primary button-small" disabled={retryingUploadId!==null||retryingSelectedUploads} onClick={()=>void retryUpload(upload)} aria-label={`Retry upload ${upload.file.name}, ${formatStorageBytes(upload.file.size)}, ${upload.file.type||'Media type unavailable'}`} data-testid={`button-retry-media-${upload.id}`}>{retryingUploadId===upload.id?'Retrying…':'Retry upload'}</button>{isMp3MediaFile(upload.file)&&<FailedUploadAudioPreview uploadId={upload.id} file={upload.file}/>}<button className="button button-ghost button-small" disabled={retryingUploadId===upload.id||retryingSelectedUploads} onClick={()=>dismissFailedUpload(upload.id)} aria-label={`Dismiss ${upload.file.name}, ${formatStorageBytes(upload.file.size)}, ${upload.file.type||'Media type unavailable'}, failed upload ${index+1}`} data-testid={`button-dismiss-media-${upload.id}`}>Dismiss</button></div>)}</div>}
        {dismissedUploadForUndo&&<div className="alert" role="status" data-testid="status-dismissed-media-upload">Dismissed {dismissedUploadForUndo.upload.file.name}. <button className="button button-ghost button-small" onClick={undoDismissedUpload} data-testid="button-undo-dismiss-media">Undo</button></div>}

        <section className="layer-mixer-panel" aria-labelledby="layer-mixer-title" data-testid="layer-mixer">
          <div>
            <p className="layer-mixer-kicker">One instrumental · multiple clips</p>
            <h3 id="layer-mixer-title">Layer soundbites.</h3>
          <p className="content-help">Choose tracks by name, then set each color-coded soundbite’s start point and level over the instrumental. The instrumental starts at 0:00.</p>
          </div>
          <label className="field">Instrumental track
              <select className="select" value={instrumentalId} disabled={processingId!==null} onChange={event=>{const id=event.currentTarget.value;setInstrumentalDuration(null);setInstrumentalDurationError('');setInstrumentalId(id);setSoundbiteIds(current=>current.filter(item=>item!==id));setLayerStartSeconds(current=>{const next={...current};delete next[id];return next;});setSoundbiteTrimStartSeconds(current=>{const next={...current};delete next[id];return next;});setSoundbiteTrimEndSeconds(current=>{const next={...current};delete next[id];return next;});setLayerMixFeedback(null);setLayeredMixPreview(null);}} data-testid="select-layer-instrumental">
              <option value="">Choose instrumental by name</option>
              {missingInstrumental&&<option value={instrumentalId} disabled>Unavailable saved source ({instrumentalId}) — choose a replacement</option>}
              {instrumentalOptions.map(song=><option key={song.id} value={song.id}>{song.title} · {trackTypeLabel(song.trackType)}{song.archived?' · Archived':''}{(song.audioName||song.videoName)&&` · ${song.audioName||song.videoName}`}</option>)}
            </select>
            {missingInstrumental&&<p className="layer-timing-error" role="alert" data-testid="missing-mixer-instrumental">The instrumental saved in this draft is no longer in your library. Choose a replacement; the saved selection is kept until then.</p>}
           {instrumentalOptions.length===0&&<span className="content-help">No Instrumental or uncategorized tracks yet. Assign a type to a track below.</span>}
          </label>
           {instrumentalTrack&&(instrumentalPreviewBlob?
             <LayeredMixPreview ref={mixPreviewRef} instrumental={instrumentalPreviewBlob} title={instrumentalTrack.title} layers={previewLayers} instrumentalVolume={instrumentalVolume}/>:
             <div className="layer-instrumental-preview"><strong>Listen while placing clips</strong><button className="button button-soft button-small" disabled={processingId!==null} onClick={()=>void prepareInstrumentalPreview()} data-testid="button-prepare-instrumental-preview">{processingId==='instrumental-preview'?'Extracting preview audio…':'Extract audio to preview'}</button></div>)}
          <div className="layer-mixer-soundbites">
            <div className="layer-mixer-list-heading"><strong>Soundbites</strong><span className="row-meta">{soundbiteIds.length} selected · up to {MAX_SOUND_BITE_LAYERS}</span></div>
            {soundbiteOptions.length===0?<p className="content-help">Choose a Soundbite or an uncategorized track. You can set a track’s type below.</p>:<div className="layer-mixer-picks">
              {soundbiteOptions.map(song=><label className="layer-mixer-pick" key={song.id} data-testid={`layer-soundbite-${song.id}`}>
                 <input type="checkbox" checked={soundbiteIds.includes(song.id)} disabled={processingId!==null} onChange={event=>{
                   if(event.currentTarget.checked){
                    if(soundbiteIds.length>=MAX_SOUND_BITE_LAYERS){setLayerMixFeedback({kind:'error',text:`The mixer supports up to ${MAX_SOUND_BITE_LAYERS} soundbites at once.`});return;}
                    setSoundbiteIds(current=>current.includes(song.id)?current:[...current,song.id]);
                    setLayerStartSeconds(current=>({...current,[song.id]:current[song.id]??0}));
                     setSoundbiteTrimStartSeconds(current=>({...current,[song.id]:current[song.id]??0}));
                     setSoundbiteTrimEndSeconds(current=>({...current,[song.id]:current[song.id]??0}));
                    setSoundbiteVolumes(current=>({...current,[song.id]:current[song.id]??0.8}));
                   }else{
                     setSoundbiteIds(current=>current.filter(id=>id!==song.id));
                     setLayerStartSeconds(current=>{const next={...current};delete next[song.id];return next;});
                      setSoundbiteTrimStartSeconds(current=>{const next={...current};delete next[song.id];return next;});
                      setSoundbiteTrimEndSeconds(current=>{const next={...current};delete next[song.id];return next;});
                     setSoundbiteVolumes(current=>{const next={...current};delete next[song.id];return next;});
                   }
                    setLayeredMixPreview(null);
                  setLayerMixFeedback(null);
                }} data-testid={`checkbox-layer-soundbite-${song.id}`}/>
                <span><strong>{song.title}</strong><small>{trackTypeLabel(song.trackType)} · {song.audioName||song.videoName||'Local audio'}{song.archived?' · Archived':''}</small></span>
              </label>)}
             </div>}
              {missingSoundbiteIds.length>0&&<div className="alert" role="alert" data-testid="missing-mixer-sources"><p>Some tracks saved in this mixer draft are no longer in your library. Their placements are kept until you remove them:</p>{missingSoundbiteIds.map(id=><div className="inline-actions" key={id}><span>Unavailable soundbite · {id}</span><button type="button" className="button button-ghost button-small" data-testid={`button-remove-missing-soundbite-${id}`} onClick={()=>{setSoundbiteIds(current=>current.filter(item=>item!==id));setLayerStartSeconds(current=>{const next={...current};delete next[id];return next;});setSoundbiteTrimStartSeconds(current=>{const next={...current};delete next[id];return next;});setSoundbiteTrimEndSeconds(current=>{const next={...current};delete next[id];return next;});setSoundbiteVolumes(current=>{const next={...current};delete next[id];return next;});}}>Remove from draft</button></div>)}</div>}
          </div>
           {soundbiteIds.length>0&&<div className="layer-timing-controls" data-testid="layer-timing-controls">
             <div className="layer-mixer-list-heading"><strong>Place soundbites</strong><span className="row-meta">{instrumentalDuration===null?'Reading instrumental length…':`0:00 – ${formatAudioDuration(instrumentalDuration)}`}</span></div>
              <p className="content-help">Trim each soundbite to the section you want, audition it on its own, then set where it enters and its level. The instrumental always starts at 0:00.</p>
             {instrumentalDurationError&&<p className="layer-timing-error" role="alert">{instrumentalDurationError}</p>}
             {soundbiteIds.map(id=>{
               const song=mixableSongs.find(item=>item.id===id);
               if(!song)return null;
               const color=layerColorFor(song.id);
               const max=Math.max(1,Math.ceil(instrumentalDuration??0));
               const start=Math.min(layerStartSeconds[song.id]??0,max);
                const duration=soundbiteDurations[song.id]??0;
                const durationReady=Number.isFinite(duration)&&duration>0;
                const savedTrimStart=soundbiteTrimStartSeconds[song.id]??0;
                const savedTrimEnd=soundbiteTrimEndSeconds[song.id]??0;
                const {start:trimStart,end:trimEnd}=resolveSoundbiteTrim(duration,savedTrimStart,savedTrimEnd);
                const effectiveTrimEnd=durationReady?trimEnd:0;
                const minimum=Math.min(0.1,duration);
                const waveformBlob=song.mixedAudio??song.audio??song.sourceAudio??song.video;
               return <div className="layer-timing-row" key={song.id} data-testid={`layer-timing-${song.id}`} style={{accentColor:color}}>
                 <span className="layer-timing-swatch" style={{backgroundColor:color}} aria-hidden="true"/>
                 <span className="layer-timing-track"><span className="layer-timing-label"><strong>{song.title}</strong><output>{formatAudioDuration(start)}</output></span>
                  <input type="range" min="0" max={max} step="1" value={start} disabled={processingId!==null||instrumentalDuration===null} style={{accentColor:color}} aria-label={`Start ${song.title} over the instrumental`} data-testid={`range-layer-start-${song.id}`} onChange={event=>{const seconds=Number(event.currentTarget.value);setLayerStartSeconds(current=>({...current,[song.id]:seconds}));setLayeredMixPreview(null);}}/>
                   <span className="layer-timing-scale"><span>0:00</span><span>{instrumentalDuration===null?'—':formatAudioDuration(instrumentalDuration)}</span></span>
                    <div className="layer-clip-trim" data-testid={`layer-trim-controls-${song.id}`}>
                      <div className="layer-timing-label"><strong>Use this section</strong><output>{durationReady?`${formatAudioTrimTime(trimStart)} – ${formatAudioTrimTime(trimEnd)} of ${formatAudioTrimTime(duration)}`:'Reading soundbite length…'}</output></div>
                      {waveformBlob&&durationReady&&<SoundbiteWaveform id={song.id} blob={waveformBlob} duration={duration} trimStart={trimStart} trimEnd={trimEnd} color={color} title={song.title}/>}
                      <label className="layer-clip-trim-control"><span>Trim in <output>{formatAudioTrimTime(trimStart)}</output></span><input type="range" min="0" max={Math.max(0,effectiveTrimEnd-minimum)} step="0.1" value={trimStart} disabled={processingId!==null||!durationReady} style={{accentColor:color}} aria-label={`Trim in ${song.title}`} data-testid={`range-layer-trim-in-${song.id}`} onChange={event=>{const seconds=Number(event.currentTarget.value);setSoundbiteTrimStartSeconds(current=>({...current,[song.id]:seconds}));setLayeredMixPreview(null);}}/></label>
                      <label className="layer-clip-trim-control"><span>Trim out <output>{formatAudioTrimTime(trimEnd)}</output></span><input type="range" min={Math.min(duration,trimStart+minimum)} max={duration} step="0.1" value={trimEnd} disabled={processingId!==null||!durationReady} style={{accentColor:color}} aria-label={`Trim out ${song.title}`} data-testid={`range-layer-trim-out-${song.id}`} onChange={event=>{const seconds=Number(event.currentTarget.value);setSoundbiteTrimEndSeconds(current=>({...current,[song.id]:seconds}));setLayeredMixPreview(null);}}/></label>
                      <button type="button" className="button button-ghost button-small" disabled={processingId!==null||!durationReady||(savedTrimStart===0&&savedTrimEnd===0)} onClick={()=>{setSoundbiteTrimStartSeconds(current=>({...current,[song.id]:0}));setSoundbiteTrimEndSeconds(current=>({...current,[song.id]:0}));setLayeredMixPreview(null);}} data-testid={`button-reset-layer-trim-${song.id}`}>Use full clip</button>
                    </div>
                    {soundbiteDurationErrors[song.id]&&<p className="layer-timing-error" role="alert" data-testid={`layer-duration-error-${song.id}`}>{soundbiteDurationErrors[song.id]}</p>}
                   <div className="inline-actions">
                     <TrimmedSoundbiteAudition id={song.id} title={song.title} blob={song.mixedAudio??song.audio??song.sourceAudio??song.video!} trimStartSeconds={trimStart} trimEndSeconds={trimEnd} duration={duration} disabled={processingId!==null||!durationReady} isPlaying={auditioningSoundbiteId===song.id} register={registerAuditionAudio} onStart={startSoundbiteAudition} onStop={stopSoundbiteAudition}/>
                     <button type="button" className="button button-soft button-small" disabled={processingId!==null||!instrumentalPreviewBlob||instrumentalDuration===null} onClick={event=>{event.preventDefault();mixPreviewRef.current?.playFrom(start);}} data-testid={`button-hear-bite-${song.id}`}>Hear bite here</button>
                   </div>
                   <label className="layer-mixer-level layer-clip-level"><span><span>{song.title} level</span><strong>{Math.round((soundbiteVolumes[song.id]??0.8)*100)}%</strong></span><input type="range" min="0" max="1" step="0.05" value={soundbiteVolumes[song.id]??0.8} disabled={processingId!==null} style={{accentColor:color}} aria-label={`Level ${song.title}`} data-testid={`range-layer-volume-${song.id}`} onChange={event=>{const volume=Number(event.currentTarget.value);setSoundbiteVolumes(current=>({...current,[song.id]:volume}));setLayeredMixPreview(null);}}/></label>
                 </span>
               </div>;
             })}
           </div>}
          <div className="layer-mixer-levels">
          <label className="layer-mixer-level"><span>Instrumental level <strong>{Math.round(instrumentalVolume*100)}%</strong></span><input type="range" min="0" max="1" step="0.05" value={instrumentalVolume} disabled={processingId!==null} onChange={event=>{setInstrumentalVolume(Number(event.currentTarget.value));setLayeredMixPreview(null);}} data-testid="range-instrumental-volume"/></label>
          </div>
          <label className="layer-mixer-archive"><input type="checkbox" checked={archiveSoundbitesAfterMix} disabled={processingId!==null} onChange={event=>setArchiveSoundbitesAfterMix(event.currentTarget.checked)}/>Archive the selected soundbites after the mix saves. You can restore them later.</label>
            <button className="button button-primary layer-mixer-create" disabled={processingId!==null||!instrumentalTrack||soundbiteIds.length===0||missingSoundbiteIds.length>0||soundbiteIds.some(id=>!Number.isFinite(soundbiteDurations[id])||Boolean(soundbiteDurationErrors[id]))} onClick={()=>void previewLayeredMix()} data-testid="button-create-layered-mix">{processingId==='layered-mix-preview'?'Preparing temporary preview…':'Preview full mix'}</button>
           {currentLayeredMixPreview&&<RenderedMixPreview
             blob={currentLayeredMixPreview.blob}
             filename={currentLayeredMixPreview.filename}
             saved={currentLayeredMixPreview.saved}
            onPlay={()=>mixPreviewRef.current?.stop()}
            onSave={()=>void saveLayeredMix()}
             onDownload={()=>downloadBlobFromClick(currentLayeredMixPreview.blob,currentLayeredMixPreview.filename)}
            saveDisabled={processingId!==null}
            saveLabel={processingId==='layered-mix-save'?'Saving mix…':'Save mix to Your tracks'}
          />}
            {mixerDraftError?<p className="layer-mixer-feedback is-error" role="alert" data-testid="mixer-draft-error">{mixerDraftError}</p>:<p className="content-help" role="status" data-testid="mixer-draft-saved">Audio placements, soundbite trims, and video sequence selections save automatically on this device.</p>}
           {layerMixFeedback&&<p className={`layer-mixer-feedback is-${layerMixFeedback.kind}`} role={layerMixFeedback.kind==='error'?'alert':'status'} data-testid="layer-mixer-feedback">{layerMixFeedback.text}</p>}
        </section>

        <VideoClipMixer
          videoTracks={videoOptions}
          audioTracks={videoSoundtrackOptions}
          sequence={videoSequence}
          audioMode={videoAudioMode}
          soundtrackId={videoSoundtrackId}
          clipVolume={videoClipVolume}
          soundtrackVolume={videoSoundtrackVolume}
          title={videoTitle}
          busy={processingId!==null}
          status={processingStatus}
          detectCuts={detectCuts}
          onSequenceChange={setVideoSequence}
          onAudioModeChange={setVideoAudioMode}
          onSoundtrackChange={setVideoSoundtrackId}
          onClipVolumeChange={setVideoClipVolume}
          onSoundtrackVolumeChange={setVideoSoundtrackVolume}
          onTitleChange={setVideoTitle}
          onCreate={()=>void createVideoMix()}
        />

        {(activeSongs.length>0||archivedSongs.length>0)&&<div className="track-library-controls">
          {activeSongs.length>0&&<div className="track-type-filters" role="group" aria-label="Filter tracks by type" data-testid="track-type-filters">
            {TRACK_TYPE_FILTERS.map(filter=><button key={filter.value} type="button" className={`track-type-filter${trackTypeFilter===filter.value?' is-active':''}`} aria-pressed={trackTypeFilter===filter.value} onClick={()=>setTrackTypeFilter(filter.value)} data-testid={`filter-track-type-${filter.value}`}>{filter.label}<span>{trackTypeCounts[filter.value]}</span></button>)}
          </div>}
          <label className="track-size-sort"><span>Sort tracks</span><select aria-label="Sort tracks by stored media size" value={trackSizeSort} onChange={event=>setTrackSizeSort(event.currentTarget.value as TrackSizeSort)} data-testid="select-track-size-sort">
            <option value="recent">Recently updated</option>
            <option value="largest">Largest media first</option>
            <option value="smallest">Smallest media first</option>
          </select></label>
        </div>}
        {activeSongs.length===0&&content.songs.length===0?<div className="empty-state compact"><h3>Your track library is ready.</h3><p>Upload an instrumental and soundbites to begin.</p></div>:activeSongs.length===0?<div className="empty-state compact"><h3>All tracks are archived.</h3><p>Open Archived below and restore anything you want in Your tracks.</p></div>:visibleActiveSongs.length===0?<div className="empty-state compact"><h3>No {trackTypeLabel(trackTypeFilter==='all'?undefined:trackTypeFilter==='uncategorized'?undefined:trackTypeFilter).toLowerCase()} tracks yet.</h3><p>Change a track’s type or choose another filter.</p></div>:<>
          <datalist id="content-album-options">{albumNames.map(album=><option key={album} value={album}/>)}</datalist>
          <div className="track-album-groups" data-testid="track-album-groups">
            {albumGroups.map((group,index)=>{
              const defaultOpen=group.name===null;
              const isOpen=openTrackGroups[group.key]??defaultOpen;
              const groupId=`track-album-content-${index}`;
              return <section className="track-album-group" key={group.key} data-testid={`album-group-${index}`}>
                <button className="track-album-toggle" aria-expanded={isOpen} aria-controls={groupId} onClick={()=>setOpenTrackGroups(current=>({...current,[group.key]:!isOpen}))} data-testid={`button-album-group-${index}`}>
                  <span className="track-album-title"><ChevronDown size={14}/><strong>{group.name??'Unfiled'}</strong></span>
                  <span className="row-meta">{group.songs.length} {group.songs.length===1?'track':'tracks'}</span>
                </button>
                <div id={groupId} className="media-track-list" hidden={!isOpen}>
                  {group.songs.map(song=><MediaTrackCard key={song.id} song={song} songs={content.songs} albumNames={albumNames} anyProcessing={processingId!==null||deletingSongId!==null} deletingSongId={deletingSongId} processingId={processingId} processingStatus={processingStatus} archivedMode={false} onSave={saveSong} onCreateMp4={createCoverMp4ForSong} onExtractMp3={extractMp3FromAnyVideo} onPublish={togglePublish} onPlaylist={togglePlaylist} onArchive={setSongArchived} onDelete={deleteTrack} onRemoveAudio={removeAudio} onRemoveCover={removeCover} onRemoveVideo={removeVideo} onDownloadToDevice={saveStreamTrackToDevice} notify={notify}/>)}
                </div>
              </section>;
            })}
          </div>
        </>}
        {archivedSongs.length>0&&<section className="track-album-group archived-track-group" data-testid="archived-track-group">
          <button className="track-album-toggle" aria-expanded={archivedOpen} aria-controls="archived-track-list" onClick={()=>setArchivedOpen(value=>!value)} data-testid="button-archived-group">
            <span className="track-album-title"><ChevronDown size={14}/><strong>Archived tracks</strong></span><span className="row-meta">{archivedSongs.length} {archivedSongs.length===1?'track':'tracks'}</span>
          </button>
          <div id="archived-track-list" className="media-track-list" hidden={!archivedOpen}>
            {sortedArchivedSongs.map(song=><MediaTrackCard key={song.id} song={song} songs={content.songs} albumNames={albumNames} anyProcessing={processingId!==null||deletingSongId!==null} deletingSongId={deletingSongId} processingId={processingId} processingStatus={processingStatus} archivedMode onSave={saveSong} onCreateMp4={createCoverMp4ForSong} onExtractMp3={extractMp3FromAnyVideo} onPublish={togglePublish} onPlaylist={togglePlaylist} onArchive={setSongArchived} onDelete={deleteTrack} onRemoveAudio={removeAudio} onRemoveCover={removeCover} onRemoveVideo={removeVideo} onDownloadToDevice={saveStreamTrackToDevice} notify={notify}/>)}
          </div>
          <p className="content-help archived-track-help">Original files stay saved here. Tracks used in mixes show the mix name and can be restored at any time.</p>
        </section>}
        {content.songs.some(song=>song.published)&&<div className="local-feed"><div className="list-head"><h3>Content stream</h3><span className="row-meta">Local to this browser</span></div><p className="content-help" data-testid="text-local-stream-privacy">Adding a track here only changes this device’s local stream. It does not create a public link. Use Owner publishing to deliberately share a web link.</p>{content.songs.filter(song=>song.published).map(song=><PublishedSong key={song.id} song={song}/>)}</div>}
      </section>
    </div>
  </main>;
}

function MediaTrackCard({song,songs,albumNames,anyProcessing,deletingSongId,processingId,processingStatus,archivedMode,onSave,onCreateMp4,onExtractMp3,onPublish,onPlaylist,onArchive,onDelete,onRemoveAudio,onRemoveCover,onRemoveVideo,onDownloadToDevice,notify}:{song:SongProject;songs:SongProject[];albumNames:string[];anyProcessing:boolean;deletingSongId:string|null;processingId:string|null;processingStatus:{message:string;percentage:number|null};archivedMode:boolean;onSave:(song:SongProject)=>Promise<boolean>;onCreateMp4:(song:SongProject,title:string,album:string,creator:string,cover:Blob,coverName:string,lyrics:string,includeLyrics:boolean)=>Promise<boolean>;onExtractMp3:(song:SongProject)=>Promise<void>;onPublish:(song:SongProject)=>Promise<void>;onPlaylist:(song:SongProject)=>Promise<void>;onArchive:(song:SongProject,archived:boolean)=>Promise<void>;onDelete:(song:SongProject)=>Promise<void>;onRemoveAudio:(song:SongProject)=>Promise<void>;onRemoveCover:(song:SongProject)=>Promise<void>;onRemoveVideo:(song:SongProject)=>Promise<void>;onDownloadToDevice:(song:SongProject)=>Promise<void>;notify:(message:string)=>void}){
  const [labelOpen,setLabelOpen]=useState(false);
  const [label,setLabel]=useState(song.title);
  const [albumOpen,setAlbumOpen]=useState(false);
  const [albumDraft,setAlbumDraft]=useState(song.album??'');
  const [lyricsOpen,setLyricsOpen]=useState(false);
  const [lyricsDraft,setLyricsDraft]=useState(song.lyrics);
  const lyricsDraftRef=useRef(song.lyrics);
  const lyricsSaveTimerRef=useRef<number|null>(null);
  const lyricsEditingRef=useRef(false);
  const songRef=useRef(song);
  const onSaveRef=useRef(onSave);
  const [finishOpen,setFinishOpen]=useState(false);
  const [finishTitle,setFinishTitle]=useState(song.title);
  const [finishAlbum,setFinishAlbum]=useState(song.album??'');
  const [finishCreator,setFinishCreator]=useState(song.creator??'');
  const [finishCover,setFinishCover]=useState<Blob|null>(song.cover);
  const [finishCoverName,setFinishCoverName]=useState(song.coverName);
  const [finishIncludeLyrics,setFinishIncludeLyrics]=useState(Boolean(song.lyrics.trim()));
  const audio=song.mixedAudio??song.audio??song.sourceAudio;
  const audioDownloadName=song.mixedAudio
    ?song.mixedAudioName||song.audioName
    :song.audio
      ?song.audioName||song.mixedAudioName
      :song.sourceAudioName||song.audioName||song.mixedAudioName;
  const mediaSizes=getSongMediaSizes(song);
  const localAudioUrl=useBlobUrl(audio);
  const audioUrl=localAudioUrl??song.streamAudioUrl;
  const localVideoUrl=useBlobUrl(song.video);
  const videoUrl=localVideoUrl??song.streamVideoUrl;
  const coverUrl=useBlobUrl(song.cover);
  const finishCoverUrl=useBlobUrl(finishCover);
  songRef.current=song;
  onSaveRef.current=onSave;
  const usedInMixes=songs.filter(item=>item.id!==song.id&&(
    item.mixLayerBaseId===song.id
    ||item.mixLayerSourceIds?.includes(song.id)
    ||item.mixLeadSourceId===song.id
    ||item.mixBackgroundSourceId===song.id
  ));
  useEffect(()=>{if(!labelOpen)setLabel(song.title);},[song.title,labelOpen]);
  useEffect(()=>{
    if(lyricsEditingRef.current||lyricsSaveTimerRef.current!==null)return;
    lyricsDraftRef.current=song.lyrics;
    setLyricsDraft(song.lyrics);
  },[song.id,song.lyrics]);
  useEffect(()=>()=> {
    if(lyricsSaveTimerRef.current!==null){
      window.clearTimeout(lyricsSaveTimerRef.current);
      lyricsSaveTimerRef.current=null;
      if(songRef.current.lyrics!==lyricsDraftRef.current){
        void onSaveRef.current({...songRef.current,lyrics:lyricsDraftRef.current});
      }
    }
  },[]);
  const saveLyricsDraft=()=>{
    if(lyricsSaveTimerRef.current!==null){
      window.clearTimeout(lyricsSaveTimerRef.current);
      lyricsSaveTimerRef.current=null;
    }
    const currentSong=songRef.current;
    const lyrics=lyricsDraftRef.current;
    if(currentSong.lyrics!==lyrics)void onSaveRef.current({...currentSong,lyrics});
  };
  const updateLyricsDraft=(value:string)=>{
    lyricsDraftRef.current=value;
    setLyricsDraft(value);
    if(lyricsSaveTimerRef.current!==null)window.clearTimeout(lyricsSaveTimerRef.current);
    lyricsSaveTimerRef.current=window.setTimeout(()=>{
      lyricsSaveTimerRef.current=null;
      const currentSong=songRef.current;
      const lyrics=lyricsDraftRef.current;
      if(currentSong.lyrics!==lyrics)void onSaveRef.current({...currentSong,lyrics});
    },350);
  };
  const saveLabel=async()=>{
    if(await onSave({...song,title:label.trim()||'Untitled track'})){setLabelOpen(false);notify('Track label saved.');}
  };
  const toggleAlbum=()=>{
    if(!albumOpen)setAlbumDraft(song.album??'');
    setAlbumOpen(value=>!value);
  };
  const saveAlbum=async(value=albumDraft)=>{
    const cleanAlbum=value.trim();
    if(await onSave({...song,album:cleanAlbum})){
      setAlbumDraft(cleanAlbum);
      setAlbumOpen(false);
      notify(cleanAlbum?`Filed under ${cleanAlbum}.`:'Moved to Unfiled.');
    }
  };
  const toggleFinish=()=>{
    if(!finishOpen){
      setFinishTitle(song.title);
      setFinishAlbum(song.album??'');
      setFinishCreator(song.creator??'');
      setFinishCover(song.cover);
      setFinishCoverName(song.coverName);
      setFinishIncludeLyrics(Boolean(song.lyrics.trim()));
    }
    setFinishOpen(value=>!value);
  };
  const createMp4=async()=>{
    if(!finishCover){notify('Add a cover photo first.');return;}
    await onCreateMp4(song,finishTitle,finishAlbum,finishCreator,finishCover,finishCoverName||'cover.jpg',lyricsDraft,finishIncludeLyrics);
  };
  const downloadMp4=()=>{
    if(song.video)downloadBlobFromClick(song.video,song.videoName||`${safeMediaStem(song.title)}.mp4`);
  };
  return <article className="media-track-card" data-testid={`media-track-${song.id}`}>
    <div className="media-track-heading"><span className="media-type">{song.videoMixSourceIds?.length?'VIDEO MIX':song.mixInstructions?'MIX':(song.video||song.streamVideoUrl)?'MP4':'MP3'}</span><strong>{song.title||'Untitled track'}</strong></div>
    <p className="row-meta media-filename">{song.videoName||song.audioName||'Local media'}{song.mixedAudioName?` · mixed version ready`:''}</p>
    {hasUnstoredStreamMedia(song)?<p className="row-meta media-no-storage" data-testid={`media-stream-note-${song.id}`}>Streams on demand · nothing stored on your device yet. Save to device to mix offline.</p>:mediaSizes.files.length>0?<div className="media-storage-size" data-testid={`media-size-${song.id}`}>
      <p className="media-storage-size-summary"><strong>Approx. stored media:</strong> {formatStorageBytes(mediaSizes.totalBytes)}</p>
      <ul className="media-storage-size-files">{mediaSizes.files.map((file,index)=><li key={`${file.kind}-${index}`}><span>{file.name}</span><span>{formatStorageBytes(file.bytes)}</span></li>)}</ul>
      <span className="media-storage-size-note">Browser storage overhead may differ.</span>
    </div>:<p className="row-meta media-no-storage" data-testid={`media-size-none-${song.id}`}>No stored media</p>}
    {(song.album||song.creator)&&<p className="row-meta">{[song.album,song.creator?`by ${song.creator}`:''].filter(Boolean).join(' · ')}</p>}
    <label className="track-type-field"><span>Track type</span><select value={song.trackType??''} onChange={event=>void onSave({...song,trackType:(event.currentTarget.value||undefined) as SongTrackType|undefined})} aria-label={`Track type for ${song.title}`} data-testid={`select-track-type-${song.id}`}><option value="">Uncategorized</option>{TRACK_TYPE_OPTIONS.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
    {usedInMixes.length>0&&<p className="row-meta used-in-mix">Used in: {usedInMixes.map(mix=>mix.title).join(' · ')}</p>}
    {coverUrl&&<img className="media-cover-thumb" src={coverUrl} alt={`${song.title} artwork`}/>}
    {audioUrl&&<audio className="audio-preview" controls preload="metadata" src={audioUrl} aria-label={`Play ${song.title}`}/>}
    {videoUrl&&<video className="song-video" controls preload="metadata" src={videoUrl} aria-label={`Preview ${song.title}`}/>}
    <div className="media-actions">
      <button className="button button-soft button-small" onClick={()=>setLabelOpen(value=>!value)} data-testid={`button-label-${song.id}`}>Label</button>
      <button className="button button-soft button-small" onClick={toggleAlbum} data-testid={`button-album-${song.id}`}>{albumOpen?'Close album':'File to album'}</button>
      <button className="button button-ghost button-small" disabled={anyProcessing} onClick={()=>void onArchive(song,!archivedMode)} data-testid={`button-archive-${song.id}`}>{archivedMode?'Restore to tracks':'Archive'}</button>
      {hasUnstoredStreamMedia(song)&&<button className="button button-primary button-small" disabled={anyProcessing} onClick={()=>void onDownloadToDevice(song)} data-testid={`button-save-device-${song.id}`}><Download size={14}/>{processingId===song.id?'Saving to device…':'Save to device'}</button>}
      {(song.video||song.streamVideoUrl)&&!audioUrl&&<button className="button button-soft button-small" disabled={anyProcessing} onClick={()=>void onExtractMp3(song)} data-testid={`button-extract-mp3-${song.id}`}><AudioLines size={14}/>{processingId===song.id?'Working locally…':'Extract MP3'}</button>}
      {audioUrl&&<a className="button button-ghost button-small" href={audioUrl} download={audioDownloadName||`${safeMediaStem(song.title)}.mp3`} data-testid={`link-download-mp3-${song.id}`}><Download size={14}/>Download MP3</a>}
      {audioUrl&&(!song.video||song.coverVideo)&&!song.streamVideoUrl&&<button className="button button-primary button-small" disabled={anyProcessing} onClick={toggleFinish} data-testid={`button-finish-mp4-${song.id}`}><Film size={14}/>{finishOpen?'Close MP4 setup':song.coverVideo?'Update MP4':'Make cover MP4'}</button>}
      {song.video?<button className="button button-ghost button-small" onClick={downloadMp4} data-testid={`button-download-mp4-${song.id}`}><Download size={14}/>Download MP4</button>:song.streamVideoUrl?<a className="button button-ghost button-small" href={song.streamVideoUrl} download={song.videoName||`${safeMediaStem(song.title)}.mp4`} data-testid={`link-download-mp4-${song.id}`}><Download size={14}/>Download MP4</a>:null}
      {(song.audio||song.mixedAudio||song.sourceAudio)&&<button className="button button-danger button-small" onClick={()=>void onRemoveAudio(song)} data-testid={`button-remove-audio-${song.id}`}>Remove audio</button>}
      {song.cover&&<button className="button button-danger button-small" onClick={()=>void onRemoveCover(song)} data-testid={`button-remove-cover-${song.id}`}>Remove cover</button>}
      {songHasAnyMedia(song)&&<button className="button button-soft button-small" disabled={anyProcessing} onClick={()=>void onPlaylist(song)} data-testid={`button-playlist-${song.id}`}>{processingId===song.id?'Working…':song.inPlaylist?'Remove from playlist':!audioUrl&&(song.video||song.streamVideoUrl)?'Extract audio + add to playlist':'Add to playlist'}</button>}
      {songHasAnyMedia(song)&&<button className="button button-primary button-small" title={song.published?'Remove from this browser’s local stream':'Add to this browser’s local stream; this does not create a public link'} onClick={()=>void onPublish(song)} data-testid={`button-publish-${song.id}`}>{song.published?'Remove from local stream':'Add to local stream'}</button>}
      <button className="button button-danger button-small" disabled={anyProcessing||deletingSongId!==null} onClick={()=>void onDelete(song)} data-testid={`button-delete-track-${song.id}`}><Trash2 size={14}/>{deletingSongId===song.id?'Deleting…':'Delete'}</button>
    </div>
    {labelOpen&&<div className="track-action-panel"><label className="field">Track label<input className="input" maxLength={200} value={label} onChange={e=>setLabel(e.target.value)} data-testid={`input-label-${song.id}`}/></label><button className="button button-primary button-small" onClick={()=>void saveLabel()} data-testid={`button-save-label-${song.id}`}>Save label</button></div>}
    {albumOpen&&<div className="track-action-panel album-action-panel" data-testid={`panel-album-${song.id}`}>
      <div><strong>File this track into an album.</strong><p className="content-help">Choose an existing album or type a new one. Leave blank to keep it in Unfiled.</p></div>
      <label className="field">Album<input className="input" list="content-album-options" maxLength={200} value={albumDraft} onChange={e=>setAlbumDraft(e.target.value)} placeholder="Album name" data-testid={`input-album-${song.id}`}/></label>
      {song.coverVideo&&song.video&&<p className="content-help">An existing cover MP4 keeps its current text until you update it.</p>}
      <div className="inline-actions">
        <button className="button button-primary button-small" onClick={()=>void saveAlbum()} data-testid={`button-save-album-${song.id}`}>Save album</button>
        {song.album&&<button className="button button-ghost button-small" onClick={()=>void saveAlbum('')} data-testid={`button-unfile-album-${song.id}`}>Move to Unfiled</button>}
      </div>
    </div>}
    {finishOpen&&<div className="track-action-panel mp4-finish-panel" data-testid={`panel-finish-mp4-${song.id}`}>
      <div><strong>Cover photo, title, MP4.</strong><p className="content-help">Title, album, and creator appear on the cover. You can place lyrics in a white centre panel over the photo. Set them before creating; they lock while the MP4 renders.</p></div>
      <div className="field"><label htmlFor={`mp4-title-${song.id}`}>Song title</label><input id={`mp4-title-${song.id}`} className="input" type="text" inputMode="text" autoComplete="off" maxLength={200} value={finishTitle} onInput={e=>setFinishTitle(e.currentTarget.value)} onChange={e=>setFinishTitle(e.currentTarget.value)} disabled={processingId===song.id} data-testid={`input-mp4-title-${song.id}`}/></div>
      <div className="field"><label htmlFor={`mp4-album-${song.id}`}>Album</label><input id={`mp4-album-${song.id}`} className="input" type="text" inputMode="text" autoComplete="off" maxLength={200} value={finishAlbum} onInput={e=>setFinishAlbum(e.currentTarget.value)} onChange={e=>setFinishAlbum(e.currentTarget.value)} disabled={processingId===song.id} data-testid={`input-mp4-album-${song.id}`}/></div>
      <div className="field"><label htmlFor={`mp4-creator-${song.id}`}>Creator</label><input id={`mp4-creator-${song.id}`} className="input" type="text" inputMode="text" autoComplete="off" maxLength={200} value={finishCreator} onInput={e=>setFinishCreator(e.currentTarget.value)} onChange={e=>setFinishCreator(e.currentTarget.value)} disabled={processingId===song.id} data-testid={`input-mp4-creator-${song.id}`}/></div>
      {lyricsDraft.trim()&&<label className="mp4-lyrics-option"><input type="checkbox" checked={finishIncludeLyrics} disabled={processingId===song.id} onChange={event=>setFinishIncludeLyrics(event.currentTarget.checked)} data-testid={`checkbox-mp4-lyrics-${song.id}`}/><span>Put lyrics in the white centre</span></label>}
      <div className="mp4-cover-picker">
        <label className="button button-ghost button-small"><Image size={14}/>{finishCover?'Change cover photo':'Choose cover photo'}<input className="file-input" type="file" accept="image/*" disabled={processingId===song.id} onChange={e=>{const file=e.target.files?.[0];e.currentTarget.value='';if(!file)return;if(!file.type.startsWith('image/')){notify('Choose an image file for the cover.');return;}if(file.size>10*1024*1024){notify('Cover images must be 10 MiB or smaller.');return;}setFinishCover(file);setFinishCoverName(file.name);}} data-testid={`input-mp4-cover-${song.id}`}/></label>
        {finishCoverUrl?<img className="mp4-cover-preview" src={finishCoverUrl} alt={`Cover preview for ${finishTitle||song.title}`} data-testid={`img-mp4-cover-${song.id}`}/>:<span className="content-help">Choose a photo or cover image to continue.</span>}
      </div>
      <button className="button button-primary button-small mp4-create-button" disabled={anyProcessing||!finishCover||!finishTitle.trim()} onClick={()=>void createMp4()} data-testid={`button-create-mp4-${song.id}`}>{processingId===song.id?'Creating MP4 locally…':anyProcessing?'Another local task is running…':song.coverVideo?'Update MP4':'Create MP4'}</button>
      {processingId===song.id&&<div className="mp4-progress-status" role="status" aria-live="polite" data-testid={`status-mp4-${song.id}`}>
        <span>{processingStatus.message||'Preparing MP4 locally…'}</span>
        {processingStatus.percentage!==null&&<progress max={100} value={processingStatus.percentage} aria-label={`MP4 encoding progress: ${processingStatus.percentage}%`}/>}
      </div>}
      {song.coverVideo&&song.video&&<div className="mp4-ready-row"><span className="content-help">MP4 ready · {(song.video.size/1024/1024).toFixed(1)} MB</span><button className="button button-ghost button-small" onClick={downloadMp4} data-testid={`button-finish-download-mp4-${song.id}`}><Download size={14}/>Download MP4</button></div>}
    </div>}
    <details className="track-details" open={lyricsOpen} onToggle={e=>setLyricsOpen(e.currentTarget.open)}>
      <summary>Lyrics and artwork</summary>
      {song.videoMixSourceTitles&&song.videoMixSourceTitles.length>0&&<div className="mix-instructions-summary" data-testid={`video-mix-sources-${song.id}`}><strong>Video sequence sources</strong><p>{song.videoMixSourceTitles.join(' → ')}</p><span>Audio: {song.videoMixAudioMode==='silent'?'removed':song.videoMixAudioMode==='clips'?'original clip sound':song.videoMixAudioMode==='blend'?`clip sound ${Math.round((song.videoMixClipVolume??0.8)*100)}% + soundtrack ${Math.round((song.videoMixSoundtrackVolume??0.35)*100)}% · ${song.videoMixSoundtrackSourceId?songs.find(item=>item.id===song.videoMixSoundtrackSourceId)?.title??'source track unavailable':'source unavailable'}`:`MP3 soundtrack${song.videoMixSoundtrackSourceId?` · ${songs.find(item=>item.id===song.videoMixSoundtrackSourceId)?.title??'source track unavailable'}`:''}`}</span></div>}
      {song.mixLayerBaseTitle&&<div className="mix-instructions-summary"><strong>Layered mix sources</strong><p>Instrumental: {song.mixLayerBaseTitle} · starts at 0:00</p><p>Soundbites: {song.mixLayerSourceTitles?.map((title,index)=>`${title} at ${formatAudioDuration(song.mixLayerStartSeconds?.[index]??0)} · ${Math.round((song.mixLayerVolumes?.[index]??song.mixSoundbiteVolume??0.8)*100)}% level`).join(' · ')||'Source titles unavailable'}</p><span>Instrumental {Math.round((song.mixInstrumentalVolume??1)*100)}%</span></div>}
      {song.mixInstructions&&<div className="mix-instructions-summary"><strong>Mix instruction</strong><p>{song.mixInstructions}</p>{song.mixSourceTitle&&<span>Background: {song.mixSourceTitle}{song.mixCutSeconds?` · ${song.mixCutTrack==='background'?'background':'main'} ${song.mixCutMode==='natural_end'?'ends':'cuts'} at ${formatAudioDuration(song.mixCutSeconds)}`:''}</span>}</div>}
      <label className="field">Lyrics<textarea className="textarea" rows={4} value={lyricsDraft} onFocus={()=>{lyricsEditingRef.current=true;}} onChange={e=>updateLyricsDraft(e.target.value)} onBlur={()=>{lyricsEditingRef.current=false;saveLyricsDraft();}} placeholder="Add or refine lyrics…" data-testid={`input-lyrics-${song.id}`}/></label>
      <label className="button button-ghost button-small"><Image size={15}/>Add cover photo<input className="file-input" type="file" accept="image/*" onChange={e=>{const file=e.target.files?.[0];e.currentTarget.value='';if(!file)return;if(file.size>10*1024*1024){notify('Cover images must be 10 MiB or smaller.');return;}void onSave({...song,cover:file,coverName:file.name});}} data-testid={`input-cover-${song.id}`}/></label>
      {song.video&&<button className="button button-ghost button-small" onClick={()=>void onRemoveVideo(song)} data-testid={`button-remove-video-${song.id}`}>Remove MP4</button>}
    </details>
  </article>;
}

function PublishedSong({song}:{song:SongProject}){
  const videoUrl=useBlobUrl(song.video);
  const coverUrl=useBlobUrl(song.cover);
  const audioUrl=useBlobUrl(song.mixedAudio??song.audio??song.sourceAudio);
  const album=song.album?.trim();
  const creator=song.creator?.trim();
  const metadata=[album,creator?`by ${creator}`:''].filter(Boolean).join(' · ');
  return <article className="feed-item" data-testid={`published-song-${song.id}`}><strong>{song.title}</strong>{metadata&&<p className="row-meta">{metadata}</p>}{videoUrl&&<video className="song-video" controls preload="metadata" src={videoUrl} poster={coverUrl||undefined} aria-label={`Play ${song.title} video`} />}{audioUrl&&<div className="published-audio-entry">{!videoUrl&&coverUrl&&<img className="published-audio-cover" src={coverUrl} alt={`${song.title} cover art`} />}<audio className="published-audio" controls preload="metadata" src={audioUrl} aria-label={`Play ${song.title} audio`}/></div>}</article>;
}

function WorkoutPlaylistTrack({song,index,isLast,isPlaying,saving,onPlay,onMove,onRemove,onPreviewCover}:{song:SongProject;index:number;isLast:boolean;isPlaying:boolean;saving:boolean;onPlay:()=>void;onMove:(direction:-1|1)=>void;onRemove:()=>void;onPreviewCover:(song:SongProject,trigger:HTMLButtonElement)=>void}){
  const coverUrl=useBlobUrl(song.cover);
  return <div className="playlist-track" data-testid={`playlist-track-${song.id}`}>
    <div className="playlist-track-title">
      {coverUrl&&<button className="playlist-cover-button" type="button" aria-label={`View full-size cover art for ${song.title}`} onClick={event=>onPreviewCover(song,event.currentTarget)} data-testid={`button-playlist-cover-${song.id}`}><img className="playlist-cover-thumb" src={coverUrl} alt="" data-testid={`playlist-cover-${song.id}`}/></button>}
      <span className="row-meta">{String(index+1).padStart(2,'0')}</span><strong>{song.title}</strong>{isPlaying&&<span className="row-meta">Playing</span>}
    </div>
    <button className="button button-ghost button-small playlist-order-button" type="button" aria-label={`Move ${song.title} earlier`} title="Move earlier" disabled={saving||index===0} onClick={()=>onMove(-1)} data-testid={`button-playlist-earlier-${song.id}`}><ArrowUp size={14}/></button>
    <button className="button button-ghost button-small playlist-order-button" type="button" aria-label={`Move ${song.title} later`} title="Move later" disabled={saving||isLast} onClick={()=>onMove(1)} data-testid={`button-playlist-later-${song.id}`}><ArrowDown size={14}/></button>
    <button className="button button-soft button-small" onClick={onPlay} data-testid={`button-play-playlist-${song.id}`}>Play</button>
    <button className="button button-ghost button-small playlist-remove-button" type="button" aria-label={`Remove ${song.title} from playlist`} title="Remove from playlist" disabled={saving} onClick={onRemove} data-testid={`button-remove-from-playlist-${song.id}`}>Remove</button>
  </div>;
}

function WorkoutPlaylist({playlist,saving,onMove,onRemove}:{playlist:SongProject[];saving:boolean;onMove:(songId:string,direction:-1|1)=>void;onRemove:(songId:string)=>void}){
  const audioRef=useRef<HTMLAudioElement|null>(null);
  const sourcesRef=useRef(new Map<string,{blob:Blob;url:string}>());
  const retiredUrlsRef=useRef(new Set<string>());
  const currentIdRef=useRef<string|null>(null);
  const previousPlaylistRef=useRef(playlist);
  const queueOrderOverrideRef=useRef<string[]|null>(null);
  const [queueOrderOverride,setQueueOrderOverride]=useState<string[]|null>(null);
  const [currentId,setCurrentId]=useState<string|null>(null);
  const [isPlaying,setIsPlaying]=useState(false);
  const [playbackMessage,setPlaybackMessage]=useState('');
  const [manualNextIndex,setManualNextIndex]=useState<number|null>(null);
  const [coverPreview,setCoverPreview]=useState<SongProject|null>(null);
  const coverPreviewUrl=useBlobUrl(coverPreview?.cover);
  const coverCloseButtonRef=useRef<HTMLButtonElement|null>(null);
  const coverTriggerRef=useRef<HTMLButtonElement|null>(null);
  const orderedPlaylist=useMemo(()=>{
    if(!queueOrderOverride)return playlist;
    const byId=new Map(playlist.map(song=>[song.id,song]));
    const ordered=queueOrderOverride.flatMap(id=>{
      const song=byId.get(id);
      if(!song)return[];
      byId.delete(id);
      return[song];
    });
    return[...ordered,...byId.values()];
  },[playlist,queueOrderOverride]);
  const currentIndex=orderedPlaylist.findIndex(song=>song.id===currentId);
  const currentSong=currentIndex>=0?orderedPlaylist[currentIndex]:null;

  useEffect(()=>{
    const previous=previousPlaylistRef.current;
    previousPlaylistRef.current=playlist;
    if(!currentIdRef.current)return;
    const previousIds=new Set(previous.map(song=>song.id));
    const additions=playlist.filter(song=>!previousIds.has(song.id));
    const previousOrders=new Set(previous
      .filter(song=>song.inPlaylist&&typeof song.playlistOrder==='number'&&Number.isFinite(song.playlistOrder))
      .map(song=>song.playlistOrder));
    const hasPositionCollision=additions.some(song=>
      song.inPlaylist
      &&typeof song.playlistOrder==='number'
      &&Number.isFinite(song.playlistOrder)
      &&previousOrders.has(song.playlistOrder),
    );
    if(!hasPositionCollision&&!queueOrderOverrideRef.current)return;
    const liveIds=new Set(playlist.map(song=>song.id));
    const priorOrder=queueOrderOverrideRef.current??previous.map(song=>song.id);
    const nextOrder=[
      ...priorOrder.filter(id=>liveIds.has(id)),
      ...playlist.filter(song=>!priorOrder.includes(song.id)).map(song=>song.id),
    ];
    queueOrderOverrideRef.current=nextOrder;
    setQueueOrderOverride(nextOrder);
  },[playlist]);

  useEffect(()=>{
    if(!coverPreview)return;
    coverCloseButtonRef.current?.focus();
    const handleKeyDown=(event:KeyboardEvent)=>{
      if(event.key==='Escape'){
        event.preventDefault();
        setCoverPreview(null);
      }else if(event.key==='Tab'){
        event.preventDefault();
        coverCloseButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown',handleKeyDown);
    return()=>{
      document.removeEventListener('keydown',handleKeyDown);
      coverTriggerRef.current?.focus();
      coverTriggerRef.current=null;
    };
  },[coverPreview]);

  useEffect(()=>{
    const liveIds=new Set<string>();
    for(const song of playlist){
      const blob=song.mixedAudio??song.audio??song.sourceAudio;
      if(!blob){
        if(song.streamAudioUrl)liveIds.add(song.id);
        continue;
      }
      liveIds.add(song.id);
      const existing=sourcesRef.current.get(song.id);
      if(existing?.blob===blob)continue;
      const next={blob,url:URL.createObjectURL(blob)};
      sourcesRef.current.set(song.id,next);
      if(existing){
        // Keep the old source alive while the shared audio element is using it.
        // The replacement takes effect the next time playback switches tracks.
        if(currentIdRef.current===song.id)retiredUrlsRef.current.add(existing.url);
        else URL.revokeObjectURL(existing.url);
      }
    }
    if(currentIdRef.current&&!liveIds.has(currentIdRef.current)){
      audioRef.current?.pause();
      audioRef.current?.removeAttribute('src');
      audioRef.current?.load();
      currentIdRef.current=null;
      setCurrentId(null);
      setIsPlaying(false);
      setPlaybackMessage('');
      setManualNextIndex(null);
    }
    for(const [id,source] of sourcesRef.current){
      if(liveIds.has(id))continue;
      URL.revokeObjectURL(source.url);
      sourcesRef.current.delete(id);
    }
  },[playlist]);

  useEffect(()=>()=>{audioRef.current?.pause();for(const source of sourcesRef.current.values())URL.revokeObjectURL(source.url);for(const url of retiredUrlsRef.current)URL.revokeObjectURL(url);sourcesRef.current.clear();retiredUrlsRef.current.clear();},[]);

  const releaseRetiredUrls=()=>{
    for(const url of retiredUrlsRef.current)URL.revokeObjectURL(url);
    retiredUrlsRef.current.clear();
  };
  const playAt=(index:number,automatic=false)=>{
    const song=orderedPlaylist[index];
    const audio=audioRef.current;
    if(!song||!audio)return;
    const blob=song.mixedAudio??song.audio??song.sourceAudio;
    if(!blob){
      if(song.streamAudioUrl){
        currentIdRef.current=song.id;
        setCurrentId(song.id);
        setPlaybackMessage('');
        setManualNextIndex(null);
        audio.src=song.streamAudioUrl;
        releaseRetiredUrls();
        const playback=audio.play();
        if(playback)void playback.then(()=>setIsPlaying(true)).catch(()=>{
          setIsPlaying(false);
          setPlaybackMessage(automatic?'Your browser paused automatic playback. Tap Play next to continue.':'Playback did not start. Press Play on this track to try again.');
          if(automatic)setManualNextIndex(index);
        });
        return;
      }
      setPlaybackMessage(`No audio is available for ${song.title}.`);return;
    }
    let source=sourcesRef.current.get(song.id);
    if(!source||source.blob!==blob){
      if(source)URL.revokeObjectURL(source.url);
      source={blob,url:URL.createObjectURL(blob)};
      sourcesRef.current.set(song.id,source);
    }
    currentIdRef.current=song.id;
    setCurrentId(song.id);
    setPlaybackMessage('');
    setManualNextIndex(null);
    if(audio.src!==source.url){
      audio.src=source.url;
    }else{
      audio.currentTime=0;
    }
    releaseRetiredUrls();
    const playback=audio.play();
    if(playback)void playback.then(()=>setIsPlaying(true)).catch(()=>{
      setIsPlaying(false);
      setPlaybackMessage(automatic?'Your browser paused automatic playback. Tap Play next to continue.':'Playback did not start. Press Play on this track to try again.');
      if(automatic)setManualNextIndex(index);
    });
  };
  const playNext=()=>{
    const nextIndex=currentIndex+1;
    if(nextIndex>0&&nextIndex<orderedPlaylist.length)playAt(nextIndex);
  };
  const handleEnded=()=>{
    const index=orderedPlaylist.findIndex(song=>song.id===currentIdRef.current);
    if(index<0||orderedPlaylist.length===0){setIsPlaying(false);return;}
    playAt((index+1)%orderedPlaylist.length,true);
  };

  return <div className="playlist" data-testid="workout-playlist">
    <div className="list-head"><h3><Radio size={16}/> Workout playlist</h3><span className="row-meta">{orderedPlaylist.length} tracks · plays in order</span></div>
    {orderedPlaylist.length===0?<p className="content-help playlist-empty">Your workout playlist is empty. Add a track from Your tracks to start a continuous queue.</p>:<>
      {orderedPlaylist.map((song,index)=><WorkoutPlaylistTrack key={song.id} song={song} index={index} isLast={index===orderedPlaylist.length-1} isPlaying={song.id===currentId&&isPlaying} saving={saving} onMove={direction=>{queueOrderOverrideRef.current=null;setQueueOrderOverride(null);onMove(song.id,direction);}} onRemove={()=>onRemove(song.id)} onPlay={()=>playAt(index)} onPreviewCover={(selected,trigger)=>{coverTriggerRef.current=trigger;setCoverPreview(selected);}}/>)}
      <div className="playlist-player">
        <div className="playlist-now-playing"><span className="row-meta">Now playing</span><strong>{currentSong?.title??'Choose a track to start'}</strong>
          {currentIndex>=0&&currentIndex+1<orderedPlaylist.length&&<button className="button button-ghost button-small" onClick={playNext} data-testid="button-next-playlist">Next</button>}
        </div>
        <audio ref={audioRef} controls preload="metadata" onEnded={handleEnded} onPlay={()=>{setIsPlaying(true);setPlaybackMessage('');}} onPause={()=>setIsPlaying(false)} aria-label={currentSong?`Workout playlist: ${currentSong.title}`:'Workout playlist player'} data-testid="playlist-audio-player" data-current-song={currentId??''}/>
        {playbackMessage&&<div className="content-help" role="status" data-testid="playlist-playback-message">{playbackMessage}{manualNextIndex!==null&&<button className="button button-primary button-small" onClick={()=>playAt(manualNextIndex)} data-testid="button-play-next">Play next</button>}</div>}
      </div>
    </>}
    {coverPreview&&coverPreviewUrl&&<div className="playlist-cover-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setCoverPreview(null);}}>
      <section className="playlist-cover-dialog" role="dialog" aria-modal="true" aria-labelledby={`playlist-cover-title-${coverPreview.id}`} data-testid="playlist-cover-dialog">
        <div className="playlist-cover-dialog-head"><h2 id={`playlist-cover-title-${coverPreview.id}`}>{coverPreview.title} cover art</h2><button ref={coverCloseButtonRef} className="button button-ghost button-small" type="button" aria-label="Close artwork preview" onClick={()=>setCoverPreview(null)} data-testid="button-close-playlist-cover"><X size={18}/></button></div>
        <img className="playlist-cover-full" src={coverPreviewUrl} alt={`${coverPreview.title} cover art`}/>
      </section>
    </div>}
  </div>;
}
