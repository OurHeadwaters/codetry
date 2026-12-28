export function resolveSoundbiteTrim(duration:number,trimStart:number,trimEnd:number){
  if(!Number.isFinite(duration)||duration<=0)return {start:0,end:0};
  const minimum=Math.min(0.1,duration);
  const requestedStart=Number.isFinite(trimStart)?trimStart:0;
  const requestedEnd=Number.isFinite(trimEnd)?trimEnd:0;
  const end=requestedEnd>0?Math.min(duration,Math.max(minimum,requestedEnd)):duration;
  const start=Math.min(Math.max(0,requestedStart),Math.max(0,end-minimum));
  return {start,end};
}

export function buildLayerMixFilter(options:{
  soundbiteCount:number;
  instrumentalVolume:number;
  soundbiteVolume:number;
  soundbiteVolumes?:number[];
  soundbiteStartSeconds?:number[];
  soundbiteTrimStartSeconds?:number[];
  soundbiteTrimEndSeconds?:number[];
}):string{
  const instrumentalVolume=Math.min(1,Math.max(0,options.instrumentalVolume));
  const filterParts=[`[0:a]asetpts=PTS-STARTPTS,volume=${instrumentalVolume}[bed]`];
  const labels:string[]=[];
  if(options.soundbiteVolumes&&options.soundbiteVolumes.length!==options.soundbiteCount)throw new Error('Soundbite levels must match the selected soundbites.');
  for(const [label,values] of [
    ['Soundbite trim-in times',options.soundbiteTrimStartSeconds],
    ['Soundbite trim-out times',options.soundbiteTrimEndSeconds],
  ] as const){
    if(values&&values.length!==options.soundbiteCount)throw new Error(`${label} must match the selected soundbites.`);
    if(values?.some(seconds=>!Number.isFinite(seconds)||seconds<0))throw new Error(`${label} must be nonnegative numbers.`);
  }
  for(let index=0;index<options.soundbiteCount;index++){
    const seconds=options.soundbiteStartSeconds?.[index]??0;
    if(!Number.isFinite(seconds)||seconds<0)throw new Error('Soundbite start times must be nonnegative numbers.');
    const trimStart=options.soundbiteTrimStartSeconds?.[index]??0;
    const trimEnd=options.soundbiteTrimEndSeconds?.[index]??0;
    if(trimEnd>0&&trimEnd<=trimStart)throw new Error('Soundbite trim-out times must be later than their trim-in times.');
    const volume=options.soundbiteVolumes?.[index]??options.soundbiteVolume;
    if(!Number.isFinite(volume)||volume<0||volume>1)throw new Error('Soundbite levels must be between 0 and 1.');
    const delayMilliseconds=Math.round(seconds*1000);
    const delay=delayMilliseconds>0?`,adelay=${delayMilliseconds}|${delayMilliseconds}`:'';
    const label=`clip${index}`;
    const trim=trimStart>0||trimEnd>0?`atrim=start=${trimStart}${trimEnd>0?`:end=${trimEnd}`:''},`:'';
    filterParts.push(`[${index+1}:a]${trim}asetpts=PTS-STARTPTS${delay},volume=${volume}[${label}]`);
    labels.push(`[${label}]`);
  }
  const mixInputs=['[bed]',...labels].join('');
  filterParts.push(`${mixInputs}amix=inputs=${options.soundbiteCount+1}:duration=longest:dropout_transition=0:normalize=0[sum]`);
  filterParts.push('[sum]alimiter=limit=0.95[mix]');
  return filterParts.join(';');
}
