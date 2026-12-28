import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { resolveSoundbiteTrim } from '../lib/layer-mix-plan';

export type PreviewLayer={id:string;title:string;blob:Blob;startSeconds:number;trimStartSeconds:number;trimEndSeconds:number;volume:number};
export type LayeredMixPreviewHandle={playFrom:(seconds:number)=>void;stop:()=>void};

const WAVEFORM_BUCKETS=144;
const MAX_WAVEFORM_INPUT_BYTES=25*1024*1024;
const MAX_DECODED_WAVEFORM_BYTES=16*1024*1024;

type WaveformState={kind:'loading'}|{kind:'ready';peaks:number[]}|{kind:'empty';message:string}|{kind:'unsupported';message:string};

export function SoundbiteWaveform({id,blob,duration,trimStart,trimEnd,color,title}:{
  id:string;
  blob:Blob;
  duration:number;
  trimStart:number;
  trimEnd:number;
  color:string;
  title:string;
}){
  const [waveform,setWaveform]=useState<WaveformState>({kind:'loading'});
  useEffect(()=>{
    let active=true;
    setWaveform({kind:'loading'});
    const unsupported=(message:string)=>{if(active)setWaveform({kind:'unsupported',message});};
    if(blob.size===0){
      if(active)setWaveform({kind:'empty',message:'This soundbite has no audio data for a waveform.'});
      return()=>{active=false;};
    }
    if(blob.type.startsWith('video/')){
      unsupported('Waveform unavailable for video. Extract its audio to see a waveform.');
      return()=>{active=false;};
    }
    if(blob.size>MAX_WAVEFORM_INPUT_BYTES){
      unsupported('This file is too large to analyze safely. Trim controls are still available.');
      return()=>{active=false;};
    }
    if(!Number.isFinite(duration)||duration<=0){
      unsupported('Waveform unavailable because the soundbite duration could not be read.');
      return()=>{active=false;};
    }
    if(duration*48_000*2*4>MAX_DECODED_WAVEFORM_BYTES){
      unsupported('This soundbite is too long to analyze safely. Trim controls are still available.');
      return()=>{active=false;};
    }
    const AudioContextClass=window.AudioContext;
    if(!AudioContextClass){
      unsupported('Waveform analysis is not supported in this browser. Trim controls are still available.');
      return()=>{active=false;};
    }
    let context:AudioContext|undefined;
    void (async()=>{
      try{
        context=new AudioContextClass();
        const buffer=await context.decodeAudioData(await blob.arrayBuffer());
        if(!active)return;
        if(buffer.length===0||buffer.numberOfChannels===0){
          unsupported('No waveform data was found. Trim controls are still available.');
          return;
        }
        const channelData=Array.from({length:buffer.numberOfChannels},(_,index)=>buffer.getChannelData(index));
        const peaks=Array.from({length:WAVEFORM_BUCKETS},(_,bucket)=>{
          const start=Math.floor(bucket*buffer.length/WAVEFORM_BUCKETS);
          const end=Math.max(start+1,Math.floor((bucket+1)*buffer.length/WAVEFORM_BUCKETS));
          let peak=0;
          for(const channel of channelData){
            for(let sample=start;sample<Math.min(end,buffer.length);sample++)peak=Math.max(peak,Math.abs(channel[sample]));
          }
          return peak;
        });
        if(peaks.every(peak=>peak<0.00001))setWaveform({kind:'empty',message:'No audible waveform is present. Trim controls are still available.'});
        else setWaveform({kind:'ready',peaks});
      }catch{
        unsupported('This file’s audio format cannot provide a waveform. Trim controls are still available.');
      }finally{
        if(context&&context.state!=='closed')void context.close().catch(()=>{});
      }
    })();
    return()=>{active=false;};
  },[blob,duration]);

  if(waveform.kind==='loading')return <p className="layer-waveform-status" role="status" data-testid={`layer-waveform-loading-${id}`}>Loading waveform…</p>;
  if(waveform.kind==='empty')return <p className="layer-waveform-status" data-testid={`layer-waveform-empty-${id}`}>{waveform.message}</p>;
  if(waveform.kind==='unsupported')return <p className="layer-waveform-status" data-testid={`layer-waveform-unsupported-${id}`}>{waveform.message}</p>;

  const section=resolveSoundbiteTrim(duration,trimStart,trimEnd);
  const left=Math.max(0,Math.min(1,section.start/duration));
  const right=Math.max(left,Math.min(1,section.end/duration));
  const selectionStart=left*600;
  const selectionEnd=right*600;
  return <svg className="layer-waveform" viewBox="0 0 600 64" preserveAspectRatio="none" role="img" aria-label={`Waveform for ${title}, selected section ${section.start.toFixed(1)} to ${section.end.toFixed(1)} seconds`} data-testid={`layer-waveform-${id}`}>
    <rect x={selectionStart} y="0" width={Math.max(0,selectionEnd-selectionStart)} height="64" rx="4" fill={color} opacity=".12"/>
    {waveform.peaks.map((peak,index)=>{
      const x=(index+0.5)*600/waveform.peaks.length;
      const height=Math.max(2,peak*56);
      const selected=x>=selectionStart&&x<=selectionEnd;
      return <rect key={index} x={x} y={(64-height)/2} width={Math.max(1,600/waveform.peaks.length-1)} height={height} rx="1" fill={color} opacity={selected?'.95':'.3'}/>;
    })}
    <line x1={selectionStart} x2={selectionStart} y1="3" y2="61" stroke={color} strokeWidth="2"/>
    <line x1={selectionEnd} x2={selectionEnd} y1="3" y2="61" stroke={color} strokeWidth="2"/>
  </svg>;
}

function useMediaUrl(blob:Blob){
  const [url,setUrl]=useState('');
  useEffect(()=>{
    const next=URL.createObjectURL(blob);
    setUrl(next);
    return()=>URL.revokeObjectURL(next);
  },[blob]);
  return url;
}

function ClipAudio({layer,register,onReady}:{layer:PreviewLayer;register:(id:string,audio:HTMLAudioElement|null)=>void;onReady:()=>void}){
  const url=useMediaUrl(layer.blob);
  const ref=useCallback((audio:HTMLAudioElement|null)=>register(layer.id,audio),[layer.id,register]);
  return <audio hidden preload="auto" src={url||undefined} ref={ref} onLoadedMetadata={onReady} data-testid={`audio-layer-bite-${layer.id}`}/>;
}

export function TrimmedSoundbiteAudition({id,title,blob,trimStartSeconds,trimEndSeconds,duration,disabled,isPlaying,register,onStart,onStop}:{
  id:string;
  title:string;
  blob:Blob;
  trimStartSeconds:number;
  trimEndSeconds:number;
  duration:number;
  disabled:boolean;
  isPlaying:boolean;
  register:(id:string,audio:HTMLAudioElement|null)=>void;
  onStart:(id:string)=>void;
  onStop:(id:string)=>void;
}){
  const url=useMediaUrl(blob);
  const audio=useRef<HTMLAudioElement|null>(null);
  const [error,setError]=useState('');
  const endSeconds=trimEndSeconds>0?Math.min(trimEndSeconds,duration):duration;
  const startSeconds=Math.min(Math.max(0,trimStartSeconds),Math.max(0,endSeconds-0.1));
  const bounds=useRef({startSeconds,endSeconds});
  bounds.current={startSeconds,endSeconds};
  const ref=useCallback((element:HTMLAudioElement|null)=>{
    const previous=audio.current;
    if(previous&&previous!==element)previous.pause();
    audio.current=element;
    register(id,element);
  },[id,register]);
  const stop=useCallback(()=>{
    const element=audio.current;
    if(element){
      element.pause();
      try{element.currentTime=startSeconds;}catch{}
    }
    onStop(id);
  },[id,onStop,startSeconds]);

  useEffect(()=>()=>audio.current?.pause(),[]);
  useEffect(()=>{
    const element=audio.current;
    if(!element||element.paused)return;
    if(element.currentTime<startSeconds){
      element.currentTime=startSeconds;
    }else if(element.currentTime>=endSeconds){
      stop();
    }
  },[startSeconds,endSeconds,stop]);
  useEffect(()=>{
    if(!isPlaying)return;
    const timer=window.setInterval(()=>{
      const element=audio.current;
      if(element&&!element.paused&&element.currentTime>=bounds.current.endSeconds)stop();
    },25);
    return()=>window.clearInterval(timer);
  },[isPlaying,stop]);

  const play=()=>{
    const element=audio.current;
    if(!element)return;
    setError('');
    onStart(id);
    try{
      element.currentTime=startSeconds;
      void element.play().catch(()=>{
        onStop(id);
        setError(`Could not play “${title}”. Try extracting its MP3 first if it is a video.`);
      });
    }catch{
      onStop(id);
      setError(`Could not seek “${title}” to its selected section.`);
    }
  };

  return <div className="soundbite-audition" data-testid={`soundbite-audition-${id}`}>
    <audio ref={ref} hidden preload="metadata" src={url||undefined} onPlay={()=>onStart(id)} onPause={()=>onStop(id)}
      onTimeUpdate={event=>{
        const element=event.currentTarget;
        const current=bounds.current;
        if(element.currentTime<current.startSeconds)element.currentTime=current.startSeconds;
        else if(element.currentTime>=current.endSeconds)stop();
      }}
      onError={()=>setError(`Could not play “${title}”. Try extracting its MP3 first if it is a video.`)}
      aria-label={`Audition ${title} from ${formatAuditionTime(startSeconds)} to ${formatAuditionTime(endSeconds)}`}
      data-testid={`audio-audition-${id}`}/>
    {isPlaying
      ?<button type="button" className="button button-ghost button-small" onClick={stop} data-testid={`button-stop-audition-${id}`}>Stop audition</button>
      :<button type="button" className="button button-soft button-small" onClick={play} disabled={disabled||!url||!Number.isFinite(duration)||duration<=0} data-testid={`button-play-audition-${id}`}>Audition section</button>}
    {error&&<span role="alert" className="layer-timing-error">{error}</span>}
  </div>;
}

function formatAuditionTime(seconds:number){
  const value=Math.max(0,seconds);
  const minutes=Math.floor(value/60);
  return `${minutes}:${(value-minutes*60).toFixed(1).padStart(4,'0')}`;
}

const LayeredMixPreview=forwardRef<LayeredMixPreviewHandle,{instrumental:Blob;title:string;layers:PreviewLayer[];instrumentalVolume:number}>(function LayeredMixPreview({instrumental,title,layers,instrumentalVolume},ref){
  const master=useRef<HTMLAudioElement|null>(null);
  const clips=useRef(new Map<string,HTMLAudioElement>());
  const pending=useRef(new WeakSet<HTMLAudioElement>());
  const blocked=useRef(new WeakSet<HTMLAudioElement>());
  const [playing,setPlaying]=useState(false);
  const [message,setMessage]=useState('');
  const url=useMediaUrl(instrumental);
  const register=useCallback((id:string,audio:HTMLAudioElement|null)=>{
    const previous=clips.current.get(id);
    if(previous&&previous!==audio)previous.pause();
    if(audio)clips.current.set(id,audio);
    else clips.current.delete(id);
  },[]);
  const sync=useCallback(()=>{
    const audio=master.current;
    if(!audio)return;
    const shouldPlay=!audio.paused&&!audio.ended;
    for(const layer of layers){
      const clip=clips.current.get(layer.id);
      if(!clip)continue;
      clip.volume=layer.volume;
      if(!Number.isFinite(clip.duration)||clip.duration<=0)continue;
      const elapsed=audio.currentTime-layer.startSeconds;
      const {start:trimStart,end:trimEnd}=resolveSoundbiteTrim(clip.duration,layer.trimStartSeconds,layer.trimEndSeconds);
      const segmentDuration=Math.max(0,trimEnd-trimStart);
      const pastEnd=Number.isFinite(segmentDuration)&&elapsed>=segmentDuration;
      if(!shouldPlay||elapsed<0||pastEnd){
        if(!clip.paused)clip.pause();
        continue;
      }
      try{
        const sourceTime=trimStart+elapsed;
        if(clip.paused||Math.abs(clip.currentTime-sourceTime)>0.2)clip.currentTime=sourceTime;
        if(clip.paused&&!pending.current.has(clip)&&!blocked.current.has(clip)){
          pending.current.add(clip);
          void clip.play().catch((error:unknown)=>{
            if(audio.paused||(error instanceof DOMException&&error.name==='AbortError'))return;
            blocked.current.add(clip);
            audio.pause();
            setPlaying(false);
            setMessage(`Could not preview “${layer.title}”. Pause and play again, or extract its MP3 first if it is a video.`);
          }).finally(()=>pending.current.delete(clip));
        }
      }catch{
        audio.pause();
        setPlaying(false);
        setMessage(`Could not seek the preview for “${layer.title}”. Try extracting its MP3 first.`);
      }
    }
  },[layers]);
  const stop=useCallback(()=>{
    master.current?.pause();
    for(const clip of clips.current.values())clip.pause();
    setPlaying(false);
  },[]);
  useImperativeHandle(ref,()=>({
    stop,
    playFrom(seconds){
      const audio=master.current;
      if(!audio)return;
      blocked.current=new WeakSet();
      setMessage('');
      try{
        audio.currentTime=Math.max(0,seconds);
        sync();
        void audio.play().then(()=>{setPlaying(true);sync();}).catch(()=>setMessage('Playback was blocked. Press play on the mix player to listen.'));
      }catch{setMessage('The instrumental is still loading. Try again when its duration appears.');}
    },
  }),[stop,sync]);

  useEffect(()=>{
    if(master.current)master.current.volume=instrumentalVolume;
  },[instrumentalVolume]);
  useEffect(()=>{
    sync();
    if(!playing)return;
    const timer=window.setInterval(sync,50);
    return()=>window.clearInterval(timer);
  },[playing,sync]);
  useEffect(()=>()=>{
    for(const clip of clips.current.values())clip.pause();
  },[]);

  return <div className="layer-instrumental-preview" data-testid="layer-instrumental-preview">
    <strong>Listen while placing clips</strong>
    <audio controls preload="metadata" src={url||undefined} ref={master} aria-label={`Play instrumental ${title} with selected soundbites`} data-testid="audio-layer-instrumental-preview"
      onPlay={()=>{blocked.current=new WeakSet();setMessage('');setPlaying(true);sync();}}
      onPause={()=>{setPlaying(false);sync();}}
      onEnded={()=>{setPlaying(false);sync();}}
      onSeeked={sync}
      onError={()=>setMessage('Could not play this instrumental. Try extracting its MP3 first.')}/>
    {layers.map(layer=><ClipAudio key={layer.id} layer={layer} register={register} onReady={sync}/>)}
    <p className="content-help">Play to hear the music with selected bites. Use “Hear bite here” beside a timing slider to jump straight to that clip. Preview stops with the instrumental; “Create full-track preview” includes every clip tail.</p>
    {message&&<p role="alert" className="layer-timing-error">{message}</p>}
  </div>;
});
export default LayeredMixPreview;

export function RenderedMixPreview({blob,filename,saved,onDownload,onPlay,onSave,saveDisabled=false,saveLabel='Save mix to Your tracks'}:{
  blob:Blob;
  filename:string;
  saved:boolean;
  onDownload:()=>void;
  onPlay:()=>void;
  onSave:()=>void;
  saveDisabled?:boolean;
  saveLabel?:string;
}){
  const url=useMediaUrl(blob);
  const audio=useRef<HTMLAudioElement|null>(null);
  const [error,setError]=useState('');
  useEffect(()=>()=>{audio.current?.pause();},[]);
  return <section className="layer-instrumental-preview" aria-label="Layered mix preview" data-testid="rendered-mix-preview">
    <strong>{saved?'Saved full mix':'Temporary full-track preview'}</strong>
    <span className="row-meta">{filename}</span>
    <audio ref={audio} controls preload="metadata" src={url||undefined} onPlay={onPlay} onError={()=>setError(saved?'Could not play the finished MP3 in this browser. The file is still available to download.':'Could not play the temporary preview. Adjust the mix and preview it again.')} aria-label={saved?'Play the saved full MP3':'Play the temporary full-track mix preview'} data-testid="audio-rendered-mix-preview"/>
    <p className="content-help">{saved?'This mix is saved in Your tracks and is not part of the workout playlist. This is the exact MP3 you can download.':'This preview has not been saved or added to the workout playlist. Save it to Your tracks when you are ready; change timings or levels above to replace this preview.'}</p>
    {error&&<p role="alert" className="layer-timing-error">{error}</p>}
    {saved
      ?<button className="button button-primary button-small" onClick={onDownload} data-testid="button-download-layered-mix">Download MP3</button>
      :<button className="button button-primary button-small" disabled={saveDisabled} onClick={onSave} data-testid="button-save-layered-mix">{saveLabel}</button>}
  </section>;
}
