import { FFmpeg } from '@ffmpeg/ffmpeg';
import coreURL from '@ffmpeg/core?url';
import wasmURL from '@ffmpeg/core/wasm?url';
import { MAX_SOUND_BITE_LAYERS, MAX_VIDEO_MIX_CLIPS, MAX_VIDEO_MIX_INPUT_BYTES, MAX_SUNO_VIDEO_BYTES, type VideoAudioMode } from './content-repository';
import { buildLayerMixFilter } from './layer-mix-plan';

let ffmpegPromise: Promise<FFmpeg> | null = null;
export type CoverMp4ProgressStage='preparing'|'duration'|'loading'|'staging'|'encoding';
export type CoverMp4Progress=(stage:CoverMp4ProgressStage,percentage?:number)=>void;
export type VideoMontageProgressStage='preparing'|'checking'|'loading'|'staging'|'encoding';
export type VideoMontageProgress=(stage:VideoMontageProgressStage,percentage?:number)=>void;
export type VideoMontageClip={blob:Blob;fileName:string;sourceId?:string;trimStartSeconds?:number;trimEndSeconds?:number};
export type VideoCutDetectionProgress=(processed:number,total:number)=>void;

const COVER_TARGET_BYTES=Math.floor(MAX_SUNO_VIDEO_BYTES*0.94);
const COVER_AUDIO_BITRATE=128_000;
const COVER_BITRATE_SAFETY=0.92;

export function calculateCoverVideoBitrate(durationSeconds:number){
  if(!Number.isFinite(durationSeconds)||durationSeconds<=0)throw new Error('A valid song duration is required to size the cover video.');
  const totalBitrateBudget=(COVER_TARGET_BYTES*8)/durationSeconds;
  const videoBitrate=Math.floor((totalBitrateBudget*COVER_BITRATE_SAFETY-COVER_AUDIO_BITRATE)/1000)*1000;
  if(videoBitrate<48_000)throw new Error('This song is too long to make a clear MP4 under 20 MB. Shorten the audio and try again.');
  return videoBitrate;
}

function getFFmpeg() {
  if (!ffmpegPromise) {
    const ffmpeg = new FFmpeg();
    let timeout:number;
    const loadPromise=ffmpeg.load({ coreURL, wasmURL });
    ffmpegPromise=new Promise<FFmpeg>((resolve,reject)=>{
      timeout=window.setTimeout(()=>{
        ffmpeg.terminate();
        reject(new Error('Loading the local MP4 encoder timed out after three minutes. Your MP3 is unchanged; retry the cover export.'));
      },180_000);
      void loadPromise.then(()=>resolve(ffmpeg),reject);
    }).catch(error=>{
      ffmpegPromise=null;
      throw error;
    }).finally(()=>window.clearTimeout(timeout!));
  }
  return ffmpegPromise;
}

function bytes(data: Uint8Array | string) {
  if (typeof data === 'string') throw new Error('The local audio tool returned an unexpected text file.');
  return new Uint8Array(data);
}

function safeName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'audio';
}

async function withFfmpegFiles<T>(files: Array<{ name: string; data: Uint8Array }>, outputName: string, run: (ffmpeg: FFmpeg) => Promise<T>, onLoaded?:()=>void) {
  const ffmpeg = await getFFmpeg();
  onLoaded?.();
  const names = [...files.map(file => file.name), outputName];
  try {
    for (const file of files) await ffmpeg.writeFile(file.name, file.data);
    return await run(ffmpeg);
  } finally {
    for (const name of names) {
      try { await ffmpeg.deleteFile(name); } catch { /* remove any partial output */ }
    }
  }
}

export async function extractAudioFromVideo(video: File): Promise<Blob> {
  const id = crypto.randomUUID();
  const inputName = `source-${id}.${safeName(video.name.split('.').pop() || 'mp4')}`;
  const outputName = `extracted-${id}.mp3`;
  const inputData = new Uint8Array(await video.arrayBuffer());
  return withFfmpegFiles([{ name: inputName, data: inputData }], outputName, async ffmpeg => {
    const exitCode = await ffmpeg.exec([
      '-i', inputName, '-vn', '-map', '0:a:0', '-ac', '2', '-ar', '44100',
      '-codec:a', 'libmp3lame', '-b:a', '160k', outputName,
    ]);
    if (exitCode !== 0) throw new Error('No readable audio track was found in that video.');
    return new Blob([bytes(await ffmpeg.readFile(outputName))], { type: 'audio/mpeg' });
  });
}

export async function getAudioDuration(audioBlob: Blob): Promise<number> {
  const url = URL.createObjectURL(audioBlob);
  const audio = document.createElement('audio');
  audio.preload = 'metadata';
  return new Promise((resolve, reject) => {
    const timeout=window.setTimeout(()=>{
      cleanup();
      reject(new Error('Reading the MP3 duration timed out. Check the audio file and try again.'));
    },20_000);
    const cleanup = () => {
      window.clearTimeout(timeout);
      audio.onloadedmetadata=null;
      audio.onerror=null;
      audio.removeAttribute('src');
      URL.revokeObjectURL(url);
    };
    audio.onloadedmetadata = () => {
      const duration = audio.duration;
      cleanup();
      if (Number.isFinite(duration) && duration > 0) resolve(duration);
      else reject(new Error('Could not read the audio duration.'));
    };
    audio.onerror = () => {
      cleanup();
      reject(new Error('Could not read the audio duration.'));
    };
    audio.src = url;
  });
}

export async function getVideoDuration(videoBlob:Blob):Promise<number>{
  const url=URL.createObjectURL(videoBlob);
  const video=document.createElement('video');
  video.preload='metadata';
  return new Promise((resolve,reject)=>{
    const cleanup=()=>{
      video.removeAttribute('src');
      URL.revokeObjectURL(url);
    };
    video.onloadedmetadata=()=>{
      const duration=video.duration;
      cleanup();
      if(Number.isFinite(duration)&&duration>0)resolve(duration);
      else reject(new Error('Could not read the video duration.'));
    };
    video.onerror=()=>{
      cleanup();
      reject(new Error('Could not read the video duration.'));
    };
    video.src=url;
  });
}

export function findVideoSceneCuts(
  frames:Uint8ClampedArray[],
  times:number[],
  durationSeconds:number,
  threshold=0.42,
  minimumSceneSeconds=1.5,
):number[]{
  if(frames.length!==times.length||frames.length<2||!Number.isFinite(durationSeconds)||durationSeconds<=0)return [];
  const cuts:number[]=[];
  for(let index=1;index<frames.length;index++){
    const previous=frames[index-1];
    const current=frames[index];
    if(previous.length!==current.length||previous.length===0)continue;
    let changed=0;
    let considered=0;
    for(let pixel=0;pixel+2<current.length;pixel+=4){
      const difference=Math.abs(current[pixel]-previous[pixel])
        +Math.abs(current[pixel+1]-previous[pixel+1])
        +Math.abs(current[pixel+2]-previous[pixel+2]);
      if(difference>180)changed++;
      considered++;
    }
    if(considered===0||changed/considered<threshold)continue;
    const boundary=(times[index-1]+times[index])/2;
    if(boundary<=0||boundary>=durationSeconds)continue;
    if(cuts.length===0||boundary-cuts[cuts.length-1]>=minimumSceneSeconds)cuts.push(boundary);
  }
  return cuts;
}

export async function detectVideoSceneCuts(blob:Blob,onProgress?:VideoCutDetectionProgress):Promise<{durationSeconds:number;cutsSeconds:number[]}>{
  const url=URL.createObjectURL(blob);
  const video=document.createElement('video');
  video.preload='metadata';
  video.muted=true;
  video.playsInline=true;
  const cleanup=()=>{
    video.onloadedmetadata=null;
    video.onerror=null;
    video.onseeked=null;
    video.removeAttribute('src');
    URL.revokeObjectURL(url);
  };
  try{
    const metadata=new Promise<void>((resolve,reject)=>{
      const timeout=window.setTimeout(()=>reject(new Error('Reading the video for cut suggestions timed out.')),30_000);
      video.onloadedmetadata=()=>{window.clearTimeout(timeout);resolve();};
      video.onerror=()=>{window.clearTimeout(timeout);reject(new Error('This MP4 could not be read for cut suggestions.'));};
      video.src=url;
    });
    await metadata;
    const durationSeconds=video.duration;
    if(!Number.isFinite(durationSeconds)||durationSeconds<=0)throw new Error('Could not read the video duration for cut suggestions.');
    const interval=Math.max(0.5,durationSeconds/600);
    const times:number[]=[];
    for(let time=0.1;time<durationSeconds;time+=interval)times.push(time);
    if(times.length<2)return {durationSeconds,cutsSeconds:[]};
    const canvas=document.createElement('canvas');
    canvas.width=32;
    canvas.height=18;
    const context=canvas.getContext('2d',{willReadFrequently:true});
    if(!context)throw new Error('This browser could not prepare frames for local cut detection.');
    const frames:Uint8ClampedArray[]=[];
    for(let index=0;index<times.length;index++){
      const time=times[index];
      await new Promise<void>((resolve,reject)=>{
        const timeout=window.setTimeout(()=>reject(new Error('A video frame could not be read for cut suggestions.')),15_000);
        video.onseeked=()=>{window.clearTimeout(timeout);resolve();};
        try{video.currentTime=time;}catch(error){window.clearTimeout(timeout);reject(error);}
      });
      context.drawImage(video,0,0,canvas.width,canvas.height);
      frames.push(context.getImageData(0,0,canvas.width,canvas.height).data);
      onProgress?.(index+1,times.length);
    }
    return {durationSeconds,cutsSeconds:findVideoSceneCuts(frames,times,durationSeconds)};
  }finally{cleanup();}
}

export async function mixAudioTracks(
  sunoMp3: Blob,
  sourceAudio: Blob,
  options: {
    mainVolume: number;
    sourceVolume: number;
    sourceStartSeconds: number;
    sourceEndSeconds: number;
    mixStartSeconds: number;
    mainEndSeconds?: number;
    outputDuration?: 'main' | 'longest';
  },
): Promise<Blob> {
  const id = crypto.randomUUID();
  const mainName = `suno-${id}.mp3`;
  const sourceName = `source-${id}.mp3`;
  const outputName = `mixed-${id}.mp3`;
  const mainData = new Uint8Array(await sunoMp3.arrayBuffer());
  const sourceData = new Uint8Array(await sourceAudio.arrayBuffer());
  const level = Math.min(1, Math.max(0, options.sourceVolume));
  const mainLevel = Math.min(1, Math.max(0, options.mainVolume));
  const trim = Math.min(3600, Math.max(0, options.sourceStartSeconds));
  const end = Math.min(3600, Math.max(0, options.sourceEndSeconds));
  const delay = Math.round(Math.min(3600, Math.max(0, options.mixStartSeconds)) * 1000);
  const mainEnd = options.mainEndSeconds === undefined ? 0 : Math.min(3600, Math.max(0, options.mainEndSeconds));
  if (end > 0 && end <= trim) throw new Error('Source end must be later than its start.');
  if (options.mainEndSeconds !== undefined && mainEnd <= 0) throw new Error('Main track cut time must be greater than zero.');
  const sourceInput = ['-ss', String(trim)];
  if (end > trim) sourceInput.push('-t', String(end - trim));
  sourceInput.push('-i', sourceName);
  const mainFilter = mainEnd > 0
    ? `[0:a]atrim=end=${mainEnd},asetpts=PTS-STARTPTS,volume=${mainLevel}[main]`
    : `[0:a]volume=${mainLevel}[main]`;
  const sourceVolume = `volume=${level}`;
  const mixDuration = options.outputDuration === 'longest' ? 'longest' : 'first';
  return withFfmpegFiles([
    { name: mainName, data: mainData },
    { name: sourceName, data: sourceData },
  ], outputName, async ffmpeg => {
    const exitCode = await ffmpeg.exec([
      '-i', mainName, ...sourceInput,
      '-filter_complex',
      `${mainFilter};[1:a]${sourceVolume},adelay=${delay}|${delay}[layer];[main][layer]amix=inputs=2:duration=${mixDuration}:dropout_transition=0:normalize=0[sum];[sum]alimiter=limit=0.95[mix]`,
      '-map', '[mix]', '-codec:a', 'libmp3lame', '-b:a', '192k',
      outputName,
    ]);
    if (exitCode !== 0) throw new Error('The mix could not be rendered. Check the source audio start time and try again.');
    return new Blob([bytes(await ffmpeg.readFile(outputName))], { type: 'audio/mpeg' });
  });
}

export async function mixAudioLayers(
  instrumental:Blob,
  soundbites:Blob[],
  options:{instrumentalVolume:number;soundbiteVolume:number;soundbiteVolumes?:number[];soundbiteStartSeconds?:number[];soundbiteTrimStartSeconds?:number[];soundbiteTrimEndSeconds?:number[]},
):Promise<Blob>{
  if(soundbites.length===0)throw new Error('Choose at least one soundbite to layer over the instrumental.');
  if(soundbites.length>MAX_SOUND_BITE_LAYERS)throw new Error(`Choose no more than ${MAX_SOUND_BITE_LAYERS} soundbites at once.`);
  const id=crypto.randomUUID();
  const instrumentalName=`instrumental-${id}.mp3`;
  const outputName=`layers-${id}.mp3`;
  const instrumentalData=new Uint8Array(await instrumental.arrayBuffer());
  const soundbiteInputs=await Promise.all(soundbites.map(async(blob,index)=>({
    name:`soundbite-${index}-${id}.mp3`,
    data:new Uint8Array(await blob.arrayBuffer()),
  })));
  const filter=buildLayerMixFilter({
    soundbiteCount:soundbiteInputs.length,
    instrumentalVolume:options.instrumentalVolume,
    soundbiteVolume:options.soundbiteVolume,
    soundbiteVolumes:options.soundbiteVolumes,
    soundbiteStartSeconds:options.soundbiteStartSeconds,
    soundbiteTrimStartSeconds:options.soundbiteTrimStartSeconds,
    soundbiteTrimEndSeconds:options.soundbiteTrimEndSeconds,
  });
  return withFfmpegFiles([
    {name:instrumentalName,data:instrumentalData},
    ...soundbiteInputs,
  ],outputName,async ffmpeg=>{
    const inputs=[instrumentalName,...soundbiteInputs.map(file=>file.name)].flatMap(name=>['-i',name]);
    const exitCode=await ffmpeg.exec([
      ...inputs,
      '-filter_complex',filter,
      '-map','[mix]','-codec:a','libmp3lame','-b:a','192k',
      outputName,
    ]);
    if(exitCode!==0)throw new Error('The layered mix could not be rendered. Check that each selected track contains readable audio.');
    return new Blob([bytes(await ffmpeg.readFile(outputName))],{type:'audio/mpeg'});
  });
}

export async function createCoverMp4(audioBlob: Blob, coverFrame: Blob, metadata: { title: string; album?: string; creator?: string }, onProgress?:CoverMp4Progress): Promise<Blob> {
  const id = crypto.randomUUID();
  const audioName = `cover-audio-${id}.mp3`;
  const coverName = `cover-frame-${id}.jpg`;
  const outputName = `cover-video-${id}.mp4`;
  onProgress?.('preparing');
  const audioData = new Uint8Array(await audioBlob.arrayBuffer());
  const coverData = new Uint8Array(await coverFrame.arrayBuffer());
  onProgress?.('duration');
  const duration = await getAudioDuration(audioBlob);
  const videoBitrate=calculateCoverVideoBitrate(duration);
  onProgress?.('loading');
  const metadataArgs = ['-metadata', `title=${metadata.title}`];
  if (metadata.album?.trim()) metadataArgs.push('-metadata', `album=${metadata.album.trim()}`);
  if (metadata.creator?.trim()) metadataArgs.push('-metadata', `artist=${metadata.creator.trim()}`);

  return withFfmpegFiles([
    { name: audioName, data: audioData },
    { name: coverName, data: coverData },
  ], outputName, async ffmpeg => {
    onProgress?.('encoding',0);
    const progressListener=({progress}:{progress:number})=>{
      if(Number.isFinite(progress))onProgress?.('encoding',Math.max(0,Math.min(100,Math.round(progress*100))));
    };
    ffmpeg.on('progress',progressListener);
    let exitCode:number;
    try{exitCode=await ffmpeg.exec([
      '-loop', '1', '-framerate', '1', '-i', coverName,
      '-i', audioName,
      '-map', '0:v:0', '-map', '1:a:0',
      '-vf', 'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,format=yuv420p',
      '-r', '24', '-t', String(duration),
      '-c:v', 'libx264', '-preset', 'ultrafast', '-tune', 'stillimage',
      '-preset', 'veryfast', '-crf', '20',
      '-b:v', `${videoBitrate}`,
      '-maxrate', `${videoBitrate}`, '-bufsize', `${videoBitrate*2}`,
      '-c:a', 'aac', '-b:a', '128k', '-ar', '44100',
      ...metadataArgs,
      '-movflags', '+faststart',
      outputName,
    ],600_000);}finally{ffmpeg.off('progress',progressListener);}
    if (exitCode !== 0) throw new Error(exitCode===1?'MP4 encoding failed or exceeded the ten-minute limit. Your original track is unchanged; close and reopen MP4 setup to try again.':'The MP4 could not be rendered in this browser. Your original track is unchanged; try a smaller cover image.');
    return new Blob([bytes(await ffmpeg.readFile(outputName))], { type: 'video/mp4' });
  },()=>onProgress?.('staging'));
}

export async function createVideoMontageMp4(
  clips:VideoMontageClip[],
  options:{title:string;audioMode:VideoAudioMode;soundtrack?:Blob;clipVolume?:number;soundtrackVolume?:number},
  onProgress?:VideoMontageProgress,
):Promise<Blob>{
  if(clips.length===0)throw new Error('Choose at least one video clip.');
  if(clips.length>MAX_VIDEO_MIX_CLIPS)throw new Error(`Choose no more than ${MAX_VIDEO_MIX_CLIPS} video clips at once.`);
  const usesSoundtrack=options.audioMode==='soundtrack'||options.audioMode==='blend';
  if(usesSoundtrack&&!options.soundtrack)throw new Error('Choose an MP3 soundtrack, or select silent video.');
  if(!usesSoundtrack&&options.soundtrack)throw new Error('A soundtrack was provided for an audio mode that does not use one.');
  const sourceKeys=clips.map((clip,index)=>clip.sourceId??`clip-${index}`);
  const uniqueClips=[...new Map(clips.map((clip,index)=>[sourceKeys[index],clip])).values()];
  for(const [name,volume] of [['clip',options.clipVolume],['soundtrack',options.soundtrackVolume]] as const){
    if(volume!==undefined&&(!Number.isFinite(volume)||volume<0||volume>1))throw new Error(`The ${name} audio level must be between 0 and 1.`);
  }
  const inputBytes=uniqueClips.reduce((sum,clip)=>sum+clip.blob.size,options.soundtrack?.size??0);
  if(inputBytes>MAX_VIDEO_MIX_INPUT_BYTES)throw new Error('The selected videos and soundtrack exceed 80 MiB total. Use fewer or smaller source files.');
  onProgress?.('preparing');
  const sourceDurations=new Map<string,number>();
  for(const [index,clip] of uniqueClips.entries()){
    sourceDurations.set(clip.sourceId??`clip-${index}`,await getVideoDuration(clip.blob));
  }
  const durations=clips.map((clip,index)=>{
    const sourceDuration=sourceDurations.get(sourceKeys[index])!;
    const start=clip.trimStartSeconds??0;
    const end=clip.trimEndSeconds&&clip.trimEndSeconds>0?clip.trimEndSeconds:sourceDuration;
    if(!Number.isFinite(start)||start<0||!Number.isFinite(end)||end>sourceDuration||end<=start){
      throw new Error(`“${clip.fileName}” has an invalid suggested segment. Adjust its in and out points and try again.`);
    }
    return end-start;
  });
  const totalDuration=durations.reduce((sum,duration)=>sum+duration,0);
  if(!Number.isFinite(totalDuration)||totalDuration<=0)throw new Error('Could not read the selected video durations.');
  if(totalDuration>600)throw new Error('This first video mixer supports up to 10 minutes per export. Shorten the clip sequence and try again.');
  const id=crypto.randomUUID();
  const uniqueSourceKeys=[...new Set(sourceKeys)];
  const uniqueVideoNames=uniqueClips.map((_,index)=>`video-${index}-${id}.mp4`);
  const videoNames=sourceKeys.map(key=>uniqueVideoNames[uniqueSourceKeys.indexOf(key)]);
  const soundtrackName=`video-soundtrack-${id}.mp3`;
  const outputName=`video-montage-${id}.mp4`;
  const files=await Promise.all(uniqueClips.map(async(clip,index)=>({
    name:uniqueVideoNames[index],
    data:new Uint8Array(await clip.blob.arrayBuffer()),
  })));
  if(options.soundtrack){
    files.push({name:soundtrackName,data:new Uint8Array(await options.soundtrack.arrayBuffer())});
  }

  onProgress?.('loading');
  return withFfmpegFiles(files,outputName,async ffmpeg=>{
    let clipAudioPresent:boolean[]=[];
    if(options.audioMode==='clips'||options.audioMode==='blend'){
      onProgress?.('checking');
      for(const name of uniqueVideoNames){
        let hasAudio=false;
        const logListener=({message}:{message:string})=>{
          if(/\bAudio:/i.test(message))hasAudio=true;
        };
        ffmpeg.on('log',logListener);
        try{await ffmpeg.exec(['-hide_banner','-i',name,'-t','0.05','-f','null','-']);}
        catch{/* Stream inspection may return a nonzero code after reporting the streams. */}
        finally{ffmpeg.off('log',logListener);}
        clipAudioPresent.push(hasAudio);
      }
      const missing=clips.findIndex((clip,index)=>!clipAudioPresent[uniqueVideoNames.indexOf(videoNames[index])]);
      if(missing>=0)throw new Error(`“${clips[missing].fileName}” has no readable audio track. Choose Silent or MP3 soundtrack for this sequence.`);
    }

    const segmentIndexesBySource=uniqueSourceKeys.map(key=>sourceKeys.flatMap((sourceKey,index)=>sourceKey===key?[index]:[]));
    const videoSourceLabels=clips.map((_,index)=>`vsrc${index}`);
    const videoSourceFilters=segmentIndexesBySource.map((indexes,sourceIndex)=>
      `[${sourceIndex}:v:0]${indexes.length>1?`split=${indexes.length}`:'null'}${indexes.map(index=>`[${videoSourceLabels[index]}]`).join('')}`,
    );
    const videoFilters=videoNames.map((_,index)=>{
      const start=clips[index].trimStartSeconds??0;
      const end=start+durations[index];
      return `[${videoSourceLabels[index]}]trim=start=${start}:end=${end},setpts=PTS-STARTPTS,scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24,format=yuv420p[v${index}]`;
    });
    const filterParts=[...videoSourceFilters,...videoFilters];
    if(options.audioMode==='clips'||options.audioMode==='blend'){
      const audioSourceLabels=clips.map((_,index)=>`asrc${index}`);
      const audioSourceFilters=segmentIndexesBySource.map((indexes,sourceIndex)=>
        `[${sourceIndex}:a:0]${indexes.length>1?`asplit=${indexes.length}`:'anull'}${indexes.map(index=>`[${audioSourceLabels[index]}]`).join('')}`,
      );
      const audioFilters=videoNames.map((_,index)=>{
        return `[${audioSourceLabels[index]}]atrim=start=${clips[index].trimStartSeconds??0}:duration=${durations[index]},asetpts=PTS-STARTPTS,aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo[a${index}]`;
      });
      filterParts.push(...audioSourceFilters,...audioFilters);
      if(options.audioMode==='clips'){
        const concatInputs=videoNames.flatMap((_,index)=>[`[v${index}]`,`[a${index}]`]).join('');
        filterParts.push(`${concatInputs}concat=n=${clips.length}:v=1:a=1[vout][aout]`);
      }else{
        const videoInputs=videoNames.map((_,index)=>`[v${index}]`).join('');
        const audioInputs=videoNames.map((_,index)=>`[a${index}]`).join('');
        filterParts.push(`${videoInputs}concat=n=${clips.length}:v=1:a=0[vout]`);
        filterParts.push(`${audioInputs}concat=n=${clips.length}:v=0:a=1[clipaudio]`);
        const soundtrackIndex=uniqueClips.length;
        const clipLevel=options.clipVolume??0.8;
        const soundtrackLevel=options.soundtrackVolume??0.35;
        filterParts.push(`[clipaudio]volume=${clipLevel}[cliplevel]`);
        filterParts.push(`[${soundtrackIndex}:a:0]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,apad,atrim=duration=${totalDuration},asetpts=PTS-STARTPTS,volume=${soundtrackLevel}[music]`);
        filterParts.push('[cliplevel][music]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,alimiter=limit=0.95[aout]');
      }
    }else{
      const concatInputs=videoNames.map((_,index)=>`[v${index}]`).join('');
      filterParts.push(`${concatInputs}concat=n=${clips.length}:v=1:a=0[vout]`);
      if(options.audioMode==='soundtrack'){
        const soundtrackIndex=uniqueClips.length;
        filterParts.push(`[${soundtrackIndex}:a:0]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,apad,atrim=duration=${totalDuration},asetpts=PTS-STARTPTS[aout]`);
      }
    }
    const targetBitrate=Math.floor((18_000_000*8)/totalDuration);
    const audioBitrate=options.audioMode==='silent'?0:96_000;
    const videoBitrate=Math.min(1_500_000,targetBitrate-audioBitrate);
    if(videoBitrate<80_000)throw new Error('This video sequence is too long to fit under the 20 MB export limit. Use fewer or shorter clips.');
    const videoKbps=Math.floor(videoBitrate/1000);
    const audioKbps=Math.floor(audioBitrate/1000);
    const inputArgs=files.flatMap(file=>['-i',file.name]);
    const mapArgs=options.audioMode==='silent'?['-map','[vout]']:['-map','[vout]','-map','[aout]'];
    const audioArgs=options.audioMode==='silent'?[]:['-c:a','aac','-b:a',`${audioKbps}k`,'-ar','44100'];
    const metadataArgs=['-metadata',`title=${options.title.trim()||'Video montage'}`];
    onProgress?.('encoding',0);
    const progressListener=({progress}:{progress:number})=>{
      if(Number.isFinite(progress))onProgress?.('encoding',Math.max(0,Math.min(100,Math.round(progress*100))));
    };
    ffmpeg.on('progress',progressListener);
    let exitCode:number;
    try{
      exitCode=await ffmpeg.exec([
        ...inputArgs,
        '-filter_complex',filterParts.join(';'),
        ...mapArgs,
        '-t',String(totalDuration),
        '-c:v','libx264','-preset','ultrafast','-pix_fmt','yuv420p',
        '-b:v',`${videoKbps}k`,'-maxrate',`${videoKbps}k`,'-bufsize',`${videoKbps*2}k`,
        ...audioArgs,
        ...metadataArgs,
        '-movflags','+faststart',
        outputName,
      ],900_000);
    }finally{ffmpeg.off('progress',progressListener);}
    if(exitCode!==0)throw new Error('The MP4 sequence could not be rendered in this browser. Your original clips are unchanged; try fewer or shorter clips.');
    const result=new Blob([bytes(await ffmpeg.readFile(outputName))],{type:'video/mp4'});
    if(result.size>=MAX_SUNO_VIDEO_BYTES)throw new Error('The rendered MP4 is 20 MB or larger. Try fewer or shorter clips, then export again.');
    return result;
  },()=>onProgress?.('staging'));
}
