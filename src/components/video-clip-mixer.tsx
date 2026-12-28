import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Film, X } from 'lucide-react';
import {
  MAX_VIDEO_MIX_CLIPS,
  MAX_VIDEO_MIX_INPUT_BYTES,
  type SongProject,
  type VideoAudioMode,
  type VideoSequenceSelection,
} from '../lib/content-repository';
import type { detectVideoSceneCuts } from '../lib/audio-mixer';

type Props={
  videoTracks:SongProject[];
  audioTracks:SongProject[];
  sequence:VideoSequenceSelection[];
  audioMode:VideoAudioMode;
  soundtrackId:string;
  clipVolume:number;
  soundtrackVolume:number;
  title:string;
  busy:boolean;
  status:{message:string;percentage:number|null};
  detectCuts:typeof detectVideoSceneCuts;
  onSequenceChange:(sequence:VideoSequenceSelection[])=>void;
  onAudioModeChange:(mode:VideoAudioMode)=>void;
  onSoundtrackChange:(id:string)=>void;
  onClipVolumeChange:(volume:number)=>void;
  onSoundtrackVolumeChange:(volume:number)=>void;
  onTitleChange:(title:string)=>void;
  onCreate:()=>void;
};

function fileSize(bytes:number){
  if(bytes<1024)return `${bytes} B`;
  if(bytes<1024*1024)return `${Math.round(bytes/1024)} KiB`;
  return `${(bytes/(1024*1024)).toFixed(1)} MiB`;
}

function videoSourceName(song:SongProject){
  return song.videoName||'MP4 file';
}

function formatTime(seconds:number){
  const value=Math.max(0,Math.round(seconds*10)/10);
  const minutes=Math.floor(value/60);
  return `${minutes}:${(value-minutes*60).toFixed(1).padStart(4,'0')}`;
}

export default function VideoClipMixer({
  videoTracks,audioTracks,sequence,audioMode,soundtrackId,clipVolume,soundtrackVolume,title,busy,status,detectCuts,
  onSequenceChange,onAudioModeChange,onSoundtrackChange,onClipVolumeChange,onSoundtrackVolumeChange,onTitleChange,onCreate,
}:Props){
  const [suggestions,setSuggestions]=useState<Record<string,{durationSeconds:number;segments:{startSeconds:number;endSeconds:number}[];error?:string}>>({});
  const [detectingClipId,setDetectingClipId]=useState('');
  const [detectionProgress,setDetectionProgress]=useState(0);
  const selected=useMemo(()=>sequence.flatMap(segment=>{
    const song=videoTracks.find(item=>item.id===segment.clipId);
    return song?[{song,segment}]:[];
  }),[sequence,videoTracks]);
  const missingIds=[...new Set(sequence.map(item=>item.clipId).filter(id=>!videoTracks.some(song=>song.id===id)))];
  const selectedSourceIds=new Set(sequence.map(item=>item.clipId));
  const soundtrack=audioTracks.find(song=>song.id===soundtrackId);
  const soundtrackAudio=soundtrack?.mixedAudio??soundtrack?.audio??soundtrack?.sourceAudio;
  const usesSoundtrack=audioMode==='soundtrack'||audioMode==='blend';
  const uniqueSelected=[...new Map(selected.map(({song})=>[song.id,song])).values()];
  const totalBytes=uniqueSelected.reduce((sum,song)=>sum+(song.video?.size??0),0)+(usesSoundtrack?(soundtrackAudio?.size??0):0);
  const soundtrackMissing=usesSoundtrack&&(!soundtrack||!soundtrackAudio);
  const tooLarge=totalBytes>MAX_VIDEO_MIX_INPUT_BYTES;
  const modeDescription={
    silent:'Remove sound from every video clip.',
    clips:'Keep the sound carried by the video clips. Every selected clip needs an audio track.',
    soundtrack:'Use one library MP3 as the soundtrack and replace clip audio.',
    blend:'Mix one library MP3 with clip audio. Every clip needs audio; set each level independently.',
  }[audioMode];
  const toggleClip=(id:string,checked:boolean)=>{
    if(checked){
      if(sequence.length>=MAX_VIDEO_MIX_CLIPS)return;
      onSequenceChange([...sequence,{id:crypto.randomUUID(),clipId:id,startSeconds:0,endSeconds:0}]);
    }else onSequenceChange(sequence.filter(item=>item.clipId!==id));
  };
  const moveClip=(index:number,direction:-1|1)=>{
    const nextIndex=index+direction;
    if(nextIndex<0||nextIndex>=sequence.length)return;
    const next=[...sequence];
    [next[index],next[nextIndex]]=[next[nextIndex],next[index]];
    onSequenceChange(next);
  };
  const removeMissing=(id:string)=>onSequenceChange(sequence.filter(item=>item.clipId!==id));
  const detectForSong=async(song:SongProject)=>{
    if(!song.video)return;
    setDetectingClipId(song.id);
    setDetectionProgress(0);
    setSuggestions(current=>({...current,[song.id]:{durationSeconds:0,segments:[]}}));
    try{
      const result=await detectCuts(song.video,(processed,total)=>setDetectionProgress(total?Math.round(processed/total*100):0));
      const boundaries=[0,...result.cutsSeconds,result.durationSeconds];
      const segments=boundaries.slice(0,-1).flatMap((startSeconds,index)=>{
        const endSeconds=boundaries[index+1];
        return endSeconds-startSeconds>=0.5?[{startSeconds,endSeconds}]:[];
      });
      setSuggestions(current=>({...current,[song.id]:{durationSeconds:result.durationSeconds,segments}}));
    }catch(error){
      setSuggestions(current=>({...current,[song.id]:{durationSeconds:0,segments:[],error:error instanceof Error?error.message:'Could not suggest video cuts.'}}));
    }finally{setDetectingClipId('');}
  };
  const addSuggestion=(clipId:string,segment:{startSeconds:number;endSeconds:number})=>{
    if(sequence.length>=MAX_VIDEO_MIX_CLIPS)return;
    onSequenceChange([...sequence,{id:crypto.randomUUID(),clipId,...segment}]);
  };

  return <section className="video-mixer-panel" aria-labelledby="video-mixer-title" data-testid="video-mixer">
    <div className="video-mixer-heading">
      <div className="video-mixer-icon" aria-hidden="true"><Film size={18}/></div>
      <div>
        <p className="layer-mixer-kicker">One MP4 · multiple clips</p>
        <h3 id="video-mixer-title">Assemble a video sequence.</h3>
        <p className="content-help">Choose saved clips or find visual cut suggestions in a longer MP4. Review and adjust each in/out point before adding it to the sequence. Originals stay unchanged; detection and export run locally.</p>
      </div>
    </div>

    {videoTracks.length===0
      ?<p className="empty-state compact">Upload one or more MP4 files above to select them here.</p>
      :<div className="video-mixer-source-list" role="group" aria-label="Choose video clips">
        {videoTracks.map(song=>{
          const checked=selectedSourceIds.has(song.id);
          const suggestion=suggestions[song.id];
          return <div className="video-mixer-source-card" key={song.id} data-testid={`video-source-${song.id}`}>
            <label className="video-mixer-source">
              <input
                type="checkbox"
                checked={checked}
                disabled={busy||(!checked&&sequence.length>=MAX_VIDEO_MIX_CLIPS)}
                onChange={event=>toggleClip(song.id,event.currentTarget.checked)}
                data-testid={`checkbox-video-clip-${song.id}`}
              />
              <span><strong>{song.title}</strong><small>{videoSourceName(song)} · {fileSize(song.video?.size??0)}{song.archived?' · Archived':''}</small></span>
            </label>
            <button type="button" className="button button-ghost button-small" disabled={busy||detectingClipId!==''||!song.video} onClick={()=>void detectForSong(song)} data-testid={`button-detect-video-cuts-${song.id}`}>
              {detectingClipId===song.id?'Finding visual changes…':'Find visual cuts'}
            </button>
            {suggestion&&<div className="video-cut-suggestions" data-testid={`video-cut-suggestions-${song.id}`}>
              {suggestion.error?<p className="layer-timing-error" role="alert">{suggestion.error}</p>:suggestion.durationSeconds===0?<p className="content-help" role="status">Reading local frames for visual changes… {detectionProgress}%</p>:<>
                <p className="content-help">Visual cut suggestions only; review the in/out points. {suggestion.segments.length} segment{suggestion.segments.length===1?'':'s'} found.</p>
                {suggestion.segments.map((segment,index)=>{
                  const minimum=0.5;
                  const startMax=Math.max(segment.startSeconds,segment.endSeconds-minimum);
                  const endMin=Math.min(segment.endSeconds,segment.startSeconds+minimum);
                  return <div className="video-cut-suggestion" key={index} data-testid={`video-cut-suggestion-${song.id}-${index}`}>
                    <strong>Suggestion {index+1}</strong>
                    <output>{formatTime(segment.startSeconds)} – {formatTime(segment.endSeconds)}</output>
                    <label className="layer-clip-trim-control"><span>In <output>{formatTime(segment.startSeconds)}</output></span><input type="range" min="0" max={startMax} step="0.1" value={segment.startSeconds} disabled={busy} aria-label={`Suggestion ${index+1} in point for ${song.title}`} data-testid={`range-video-suggestion-in-${song.id}-${index}`} onChange={event=>{
                      const start=Number(event.currentTarget.value);
                      setSuggestions(current=>({...current,[song.id]:{...current[song.id],segments:current[song.id].segments.map((item,itemIndex)=>itemIndex===index?{...item,startSeconds:start,endSeconds:Math.max(item.endSeconds,start+minimum)}:item)}}));
                    }}/></label>
                    <label className="layer-clip-trim-control"><span>Out <output>{formatTime(segment.endSeconds)}</output></span><input type="range" min={endMin} max={suggestion.durationSeconds} step="0.1" value={segment.endSeconds} disabled={busy} aria-label={`Suggestion ${index+1} out point for ${song.title}`} data-testid={`range-video-suggestion-out-${song.id}-${index}`} onChange={event=>{
                      const end=Number(event.currentTarget.value);
                      setSuggestions(current=>({...current,[song.id]:{...current[song.id],segments:current[song.id].segments.map((item,itemIndex)=>itemIndex===index?{...item,endSeconds:end}:item)}}));
                    }}/></label>
                    <button type="button" className="button button-soft button-small" disabled={busy||sequence.length>=MAX_VIDEO_MIX_CLIPS} onClick={()=>addSuggestion(song.id,segment)} data-testid={`button-add-video-suggestion-${song.id}-${index}`}>Add segment to sequence</button>
                  </div>;
                })}
              </>}
            </div>}
          </div>;
        })}
      </div>}

    <div className="video-mixer-list-heading">
      <strong>Sequence</strong>
      <span className="row-meta">{sequence.length} segment{sequence.length===1?'':'s'} selected · up to {MAX_VIDEO_MIX_CLIPS}</span>
    </div>
    {sequence.length===0&&missingIds.length===0
      ?<p className="content-help">Select a full clip or add reviewed segments. The list below sets playback order.</p>
      :<ol className="video-mixer-sequence" data-testid="video-mixer-sequence">
        {selected.map(({song,segment},index)=><li key={segment.id} data-testid={`video-sequence-item-${segment.id}`}>
          <span className="video-mixer-sequence-number">{index+1}</span>
          <span className="video-mixer-sequence-name"><strong>{song.title}</strong><small>{videoSourceName(song)} · {segment.startSeconds===0&&segment.endSeconds===0?'Full clip':`${formatTime(segment.startSeconds)} – ${formatTime(segment.endSeconds)}`}</small></span>
          <div className="video-mixer-sequence-actions">
            <button type="button" className="button button-soft button-small" aria-label={`Move ${song.title} earlier`} title="Move earlier" disabled={busy||index===0} onClick={()=>moveClip(index,-1)} data-testid={`button-move-video-up-${segment.id}`}><ArrowUp size={15}/></button>
            <button type="button" className="button button-soft button-small" aria-label={`Move ${song.title} later`} title="Move later" disabled={busy||index===sequence.length-1} onClick={()=>moveClip(index,1)} data-testid={`button-move-video-down-${segment.id}`}><ArrowDown size={15}/></button>
            <button type="button" className="button button-ghost button-small" aria-label={`Remove ${song.title} segment from sequence`} disabled={busy} onClick={()=>onSequenceChange(sequence.filter(item=>item.id!==segment.id))} data-testid={`button-remove-video-clip-${segment.id}`}><X size={15}/></button>
          </div>
        </li>)}
        {missingIds.map(id=><li className="video-mixer-missing" key={id}>
          <span className="video-mixer-sequence-name"><strong>Unavailable saved video</strong><small>{id}</small></span>
          <button type="button" className="button button-ghost button-small" disabled={busy} onClick={()=>removeMissing(id)}>Remove</button>
        </li>)}
      </ol>}

    {missingIds.length>0&&<p className="layer-timing-error" role="alert">One or more saved video sources are no longer in this library. Remove them or restore the source before exporting.</p>}
    {videoTracks.length>0&&sequence.length>0&&<div className="video-mixer-settings">
      <label className="field">Export title
        <input className="input" value={title} maxLength={200} disabled={busy} onChange={event=>onTitleChange(event.currentTarget.value)} data-testid="input-video-mix-title"/>
      </label>
      <label className="field">Sound in the new MP4
        <select className="select" value={audioMode} disabled={busy} onChange={event=>onAudioModeChange(event.currentTarget.value as VideoAudioMode)} data-testid="select-video-audio-mode">
          <option value="silent">Silent · remove clip audio</option>
          <option value="clips">Keep original clip audio</option>
          <option value="soundtrack">Use an MP3 soundtrack</option>
          <option value="blend">Blend clip sound + soundtrack</option>
        </select>
        <small className="video-mixer-hint">{modeDescription}</small>
      </label>
      {usesSoundtrack&&<label className="field">Soundtrack
        <select className="select" value={soundtrackId} disabled={busy} onChange={event=>onSoundtrackChange(event.currentTarget.value)} data-testid="select-video-soundtrack">
          <option value="">Choose an MP3 by name</option>
          {audioTracks.map(song=><option key={song.id} value={song.id}>{song.title}{song.album?` · ${song.album}`:''}{song.archived?' · Archived':''}</option>)}
        </select>
      </label>}
      {audioMode==='blend'&&<div className="layer-mixer-levels video-mixer-levels" data-testid="video-mix-levels">
        <label className="layer-mixer-level"><span>Original clip sound <strong>{Math.round(clipVolume*100)}%</strong></span><input type="range" min="0" max="1" step="0.05" value={clipVolume} disabled={busy} onChange={event=>onClipVolumeChange(Number(event.currentTarget.value))} aria-label="Original clip sound level" data-testid="range-video-clip-volume"/></label>
        <label className="layer-mixer-level"><span>Soundtrack music <strong>{Math.round(soundtrackVolume*100)}%</strong></span><input type="range" min="0" max="1" step="0.05" value={soundtrackVolume} disabled={busy} onChange={event=>onSoundtrackVolumeChange(Number(event.currentTarget.value))} aria-label="Soundtrack music level" data-testid="range-video-soundtrack-volume"/></label>
      </div>}
    </div>}

    <p className={`video-mixer-size${tooLarge?' is-error':''}`} role={tooLarge?'alert':'status'} data-testid="video-mix-input-size">
      Source files: {fileSize(totalBytes)} · maximum 80 MiB total. Export must stay under 20 MB.
    </p>
    {soundtrackMissing&&<p className="layer-timing-error" role="alert" data-testid="video-mix-missing-soundtrack">Choose an MP3 soundtrack before exporting.</p>}
    {busy&&<p className="video-mixer-progress" role="status" data-testid="video-mix-progress">
      {status.message}{status.percentage!==null&&` ${status.percentage}%`}
    </p>}
    <p className="content-help video-mixer-note">Cut suggestions use sampled frame changes, not semantic scene understanding. You can use full clips or reviewed segments; transitions remain hard cuts.</p>
    <button
      type="button"
      className="button button-primary video-mixer-create"
      disabled={busy||sequence.length===0||missingIds.length>0||soundtrackMissing||tooLarge||!title.trim()}
      onClick={onCreate}
      data-testid="button-create-video-mix"
    >{busy?'Creating MP4 locally…':'Create MP4 sequence'}</button>
  </section>;
}
