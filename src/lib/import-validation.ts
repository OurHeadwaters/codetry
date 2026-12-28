import type { BookDraft, PreservedImport, ReferenceNote, SocialDraft, WorkspaceData } from './repository';
import type { BackupSong, ContentSourceHit, KittEntry, MixerDraft } from './content-repository';
import { MAX_BACKUP_MEDIA_BYTES, MAX_SOUND_BITE_LAYERS, MAX_VIDEO_MIX_CLIPS } from './content-repository.ts';

export const IMPORT_LIMITS = {
  textFileBytes: 5 * 1024 * 1024,
  totalTextBytes: 20 * 1024 * 1024,
  textFileCount: 20,
  backupBytes: 75 * 1024 * 1024,
  songMediaBytes: MAX_BACKUP_MEDIA_BYTES,
  backupRecords: 5000,
  idLength: 128,
  titleLength: 500,
  descriptionLength: 5000,
  contentLength: 5 * 1024 * 1024,
  filenameLength: 512,
  materialReviewHistoryEntries: 5000,
} as const;

export class ImportValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ImportValidationError';
  }
}

export function validateBackupSize(byteSize: number) {
  if (!Number.isFinite(byteSize) || byteSize < 0) fail('Backup size must be a valid number of bytes.');
  if (byteSize > IMPORT_LIMITS.backupBytes) fail('Backup exceeds the 75 MiB limit.');
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const fail = (message: string): never => {
  throw new ImportValidationError(message);
};

function record(value: unknown, label: string): Record<string, unknown> {
  if (!isRecord(value)) fail(`${label} must be an object.`);
  return value as Record<string, unknown>;
}

function text(value: unknown, label: string, max: number, allowEmpty = true): string {
  if (typeof value !== 'string') fail(`${label} must be text.`);
  const result = value as string;
  if (!allowEmpty && result.length === 0) fail(`${label} cannot be empty.`);
  if (result.length > max) fail(`${label} is longer than the ${max.toLocaleString()} character limit.`);
  return result;
}

function dateText(value: unknown, label: string): string {
  const result = text(value, label, 64, false);
  if (!Number.isFinite(Date.parse(result))) fail(`${label} must be a valid date.`);
  return result;
}

function reviewEntry(value: unknown, label: string, allowSnapshot = false) {
  const review = record(value, `${label} review record`);
  text(review.reviewer, `${label} reviewer`, 200, false);
  dateText(review.reviewedAt, `${label} review date`);
  if (review.note !== undefined) text(review.note, `${label} review note`, 2000);
  if (review.acceptedText !== undefined) {
    if (!allowSnapshot) fail(`${label} accepted text snapshot is only valid in review history.`);
    text(review.acceptedText, `${label} accepted text snapshot`, IMPORT_LIMITS.contentLength);
  }
}

function reviewHistory(value: unknown, label: string) {
  if (value === undefined) return;
  if (!Array.isArray(value) || value.length > IMPORT_LIMITS.materialReviewHistoryEntries) {
    fail(`${label} review history must be a list of at most ${IMPORT_LIMITS.materialReviewHistoryEntries.toLocaleString()} entries.`);
  }
  const entries = value as unknown[];
  entries.forEach((entry, index) => reviewEntry(entry, `${label} review history entry ${index + 1}`, true));
}

function material(value: unknown, label: string) {
  if (value === undefined) return;
  const data = record(value, `${label} material classification`);
  const kinds = ['source', 'interpretation', 'proposal', 'accepted'];
  const kind = text(data.kind, `${label} material kind`, 32, false);
  if (!kinds.includes(kind)) fail(`${label} has an unsupported material kind.`);
  if (!Array.isArray(data.sourceIds) || data.sourceIds.length > 200) fail(`${label} source links must be a list of at most 200 IDs.`);
  const sourceIds = data.sourceIds as unknown[];
  for (const id of sourceIds) text(id, `${label} source ID`, IMPORT_LIMITS.idLength, false);
  if (new Set(sourceIds).size !== sourceIds.length) fail(`${label} source links cannot contain duplicate IDs.`);
  if (kind === 'accepted') {
    const review = record(data.review, `${label} review record`);
    if (sourceIds.length === 0) fail(`${label} accepted material needs a source link and review record.`);
    reviewEntry(review, label);
    if (data.acceptedText !== undefined) text(data.acceptedText, `${label} accepted text snapshot`, IMPORT_LIMITS.contentLength);
  } else if (data.review !== undefined || data.acceptedText !== undefined) {
    fail(`${label} review records and accepted text snapshots are only valid for accepted material.`);
  }
}

function commonRecord(value: unknown, label: string): Record<string, unknown> {
  const data = record(value, label);
  text(data.id, `${label} ID`, IMPORT_LIMITS.idLength, false);
  dateText(data.createdAt, `${label} created date`);
  dateText(data.updatedAt, `${label} updated date`);
  reviewHistory(data.reviewHistory, label);
  material(data.material, label);
  return data;
}

function validateReference(value: unknown) {
  const data = commonRecord(value, 'Reference');
  text(data.title, 'Reference title', IMPORT_LIMITS.titleLength);
  text(data.content, 'Reference content', IMPORT_LIMITS.contentLength);
  text(data.sourceFilename, 'Reference filename', IMPORT_LIMITS.filenameLength);
  if (!Array.isArray(data.tags) || data.tags.length > 100) fail('Reference tags must be a list of at most 100 items.');
  for (const tag of data.tags as unknown[]) text(tag, 'Reference tag', 120);
  if (data.rootRecord !== undefined) {
    if (data.localRegister !== undefined) fail('A reference cannot be both a Root Atlas record and a local register entry.');
    const root = record(data.rootRecord, 'Root Atlas record metadata');
    text(root.rootId, 'Root Atlas root ID', IMPORT_LIMITS.idLength, false);
    text(root.version, 'Root Atlas root version', 80, false);
    const sourceReferenceId = text(root.sourceReferenceId, 'Root Atlas source reference ID', IMPORT_LIMITS.idLength, false);
    text(root.sourceBoundary, 'Root Atlas source boundary', IMPORT_LIMITS.contentLength, false);
    const classification = record(data.material, 'Root Atlas record classification');
    if (classification.kind !== 'interpretation') fail('A versioned Root Atlas record must remain distinct from its source-ground reference.');
    if (!Array.isArray(classification.sourceIds) || !(classification.sourceIds as unknown[]).includes(`reference:${sourceReferenceId}`)) {
      fail('A Root Atlas record must retain its cited source-ground reference.');
    }
  }
  if (data.localRegister !== undefined) {
    const local = record(data.localRegister, 'Root Atlas local register metadata');
    text(local.rootId, 'Local register root ID', IMPORT_LIMITS.idLength, false);
    text(local.rootVersion, 'Local register root version', 80, false);
    const rootReferenceId = text(local.rootReferenceId, 'Local register root reference ID', IMPORT_LIMITS.idLength, false);
    text(local.communityId, 'Local register community ID', IMPORT_LIMITS.idLength, false);
    text(local.communityName, 'Local register community name', IMPORT_LIMITS.titleLength, false);
    text(local.name, 'Local register name', IMPORT_LIMITS.titleLength, false);
    if (!['draft', 'unresolved', 'refused', 'accepted'].includes(String(local.status))) {
      fail('Local register status is unsupported.');
    }
    if (local.syntheticFixture !== undefined && typeof local.syntheticFixture !== 'boolean') {
      fail('Local register synthetic-fixture marker must be boolean.');
    }
    const classification = record(data.material, 'Local register material classification');
    if (!Array.isArray(classification.sourceIds) || !(classification.sourceIds as unknown[]).includes(`reference:${rootReferenceId}`)) {
      fail('A local register entry must retain its versioned root reference.');
    }
    if (local.status === 'accepted') {
      if (classification.kind !== 'accepted') fail('Accepted local register entries need an accepted material review.');
      reviewEntry(local.review, 'Accepted local register entry review');
      const localReview = record(local.review, 'Accepted local register entry review');
      const classificationReview = record(classification.review, 'Accepted local register material review');
      if (localReview.reviewer !== classificationReview.reviewer
        || localReview.reviewedAt !== classificationReview.reviewedAt
        || localReview.note !== classificationReview.note) {
        fail('Accepted local register review details must match their material classification.');
      }
    } else if (classification.kind !== 'interpretation' || local.review !== undefined) {
      fail('Unapproved local register entries must remain interpretations without acceptance review.');
    }
  }
}

function validateBook(value: unknown) {
  const data = commonRecord(value, 'Book');
  text(data.title, 'Book title', IMPORT_LIMITS.titleLength);
  text(data.description, 'Book description', IMPORT_LIMITS.descriptionLength);
  text(data.content, 'Book content', IMPORT_LIMITS.contentLength);
  if (typeof data.status !== 'string' || !['draft', 'in-progress', 'ready'].includes(data.status)) fail('Book status is unsupported.');
  for (const key of ['sourceWorkId', 'sourcePath', 'sourceZone', 'sourceStatus']) {
    if (data[key] !== undefined) text(data[key], `Book ${key}`, 2000);
  }
}

function validateSocial(value: unknown) {
  const data = commonRecord(value, 'Social draft');
  text(data.title, 'Social title', IMPORT_LIMITS.titleLength);
  text(data.platform, 'Social platform', 80, false);
  text(data.content, 'Social content', 200_000);
  if (typeof data.status !== 'string' || !['draft', 'ready', 'published'].includes(data.status)) fail('Social status is unsupported.');
  if (data.sourceId !== null) text(data.sourceId, 'Social source ID', 256);
}

function validateKittSource(value:unknown,index:number):ContentSourceHit{
  const source=record(value,`KITT source ${index+1}`);
  const kind=text(source.kind,`KITT source ${index+1} type`,64,false);
  if(!['reference','book','social'].includes(kind)){
    fail(`KITT source ${index+1} has an unsupported type.`);
  }
  text(source.id,`KITT source ${index+1} ID`,IMPORT_LIMITS.idLength,false);
  text(source.title,`KITT source ${index+1} title`,IMPORT_LIMITS.titleLength);
  text(source.excerpt,`KITT source ${index+1} excerpt`,4000);
  for(const field of ['rootId','rootVersion','sourceCitation','communityId','communityName','localRegisterName']){
    if(source[field]!==undefined)text(source[field],`KITT source ${index+1} ${field}`,IMPORT_LIMITS.titleLength);
  }
  if(source.localStatus!==undefined&&(typeof source.localStatus!=='string'||!['draft','unresolved','refused','accepted'].includes(source.localStatus))){
    fail(`KITT source ${index+1} has an unsupported local status.`);
  }
  return source as unknown as ContentSourceHit;
}

function validateKittEntry(value:unknown,index:number):KittEntry{
  const entry=record(value,`KITT conversation entry ${index+1}`);
  text(entry.id,`KITT conversation entry ${index+1} ID`,IMPORT_LIMITS.idLength,false);
  if(entry.role!=='you'&&entry.role!=='kitt')fail(`KITT conversation entry ${index+1} has an unsupported role.`);
  text(entry.text,`KITT conversation entry ${index+1} text`,IMPORT_LIMITS.contentLength,false);
  dateText(entry.createdAt,`KITT conversation entry ${index+1} date`);
  const sources=entry.sources;
  if(!Array.isArray(sources)||sources.length>100)fail(`KITT conversation entry ${index+1} sources must be a list of at most 100 items.`);
  const validatedSources=(sources as unknown[]).map(validateKittSource);
  const sourceKeys=new Set<string>();
  for(const source of validatedSources){
    const key=`${source.kind}:${source.id}`;
    if(sourceKeys.has(key))fail(`KITT conversation entry ${index+1} contains duplicate source link “${key}”.`);
    sourceKeys.add(key);
  }
  return {...entry,sources:validatedSources} as KittEntry;
}

function validatePreservedImport(value: unknown) {
  const data = record(value, 'Preserved import');
  text(data.id, 'Preserved import ID', IMPORT_LIMITS.idLength, false);
  text(data.filename, 'Preserved import filename', IMPORT_LIMITS.filenameLength, false);
  text(data.raw, 'Preserved import contents', IMPORT_LIMITS.backupBytes);
  text(data.reason, 'Preserved import reason', 2000, false);
  dateText(data.createdAt, 'Preserved import date');
}

const SONG_MEDIA_SLOTS=['audio','cover','video','sourceAudio','mixedAudio'] as const;
type SongMediaSlot=typeof SONG_MEDIA_SLOTS[number];

function validateSongMedia(value:unknown,label:string,slot:SongMediaSlot,filename:unknown):number{
  if(value===null)return 0;
  const media=record(value,`${label} ${slot}`);
  const name=text(media.name,`${label} ${slot} filename`,IMPORT_LIMITS.filenameLength,false);
  const type=text(media.type,`${label} ${slot} media type`,120);
  const data=text(media.data,`${label} ${slot} data`,IMPORT_LIMITS.backupBytes,false);
  const associatedName=text(filename,`${label} ${slot} filename`,IMPORT_LIMITS.filenameLength);
  if(name!==associatedName)fail(`${label} ${slot} filename does not match the song record.`);
  const encodedName=name.toLowerCase();
  if(slot==='audio'||slot==='sourceAudio'||slot==='mixedAudio'){
    if(!encodedName.endsWith('.mp3')||!['','audio/mpeg','audio/mp3','application/octet-stream'].includes(type))fail(`${label} ${slot} must be an MP3 file.`);
  }else if(slot==='video'){
    if(!encodedName.endsWith('.mp4')||!['','video/mp4'].includes(type))fail(`${label} video must be an MP4 file.`);
  }else{
    const extension=encodedName.match(/\.(png|jpe?g|webp|gif|avif|bmp|ico)$/)?.[1];
    const supported:Record<string,string[]>={png:['image/png'],jpg:['image/jpeg'],jpeg:['image/jpeg'],webp:['image/webp'],gif:['image/gif'],avif:['image/avif'],bmp:['image/bmp','image/x-ms-bmp'],ico:['image/x-icon','image/vnd.microsoft.icon']};
    if(!extension||(type!==''&&!supported[extension]?.includes(type)))fail(`${label} cover must be a supported raster image.`);
  }
  if(!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(data)){
    fail(`${label} ${slot} data is not valid base64.`);
  }
  const bytes=data.length===0?0:data.length*3/4-(data.endsWith('==')?2:data.endsWith('=')?1:0);
  if(bytes===0)fail(`${label} ${slot} file cannot be empty.`);
  return bytes;
}

function validateSong(value:unknown):{id:string;mediaBytes:number}{
  const song=record(value,'Song');
  const id=text(song.id,'Song ID',IMPORT_LIMITS.idLength,false);
  text(song.title,'Song title',IMPORT_LIMITS.titleLength);
  if(song.trackType!==undefined&&!['instrumental','soundbite','authored-song'].includes(String(song.trackType)))fail('Song trackType is not supported.');
  for(const field of ['album','creator']){
    if(song[field]!==undefined)text(song[field],`Song ${field}`,IMPORT_LIMITS.titleLength);
  }
  text(song.lyrics,'Song lyrics',IMPORT_LIMITS.contentLength);
  dateText(song.createdAt,'Song created date');
  dateText(song.updatedAt,'Song updated date');
  for(const nameKey of ['audioName','coverName','videoName','sourceAudioName','mixedAudioName']){
    if(song[nameKey]!==undefined)text(song[nameKey],`Song ${nameKey}`,IMPORT_LIMITS.filenameLength);
  }
  for(const field of ['mixInstructions','mixLeadSourceId','mixBackgroundSourceId','mixSourceTitle']){
    if(song[field]!==undefined){
      const maxLength=field==='mixInstructions'?4000:field==='mixSourceTitle'?IMPORT_LIMITS.titleLength:IMPORT_LIMITS.idLength;
      text(song[field],`Song ${field}`,maxLength);
    }
  }
  for(const field of ['mixLayerBaseId','mixLayerBaseTitle']){
    if(song[field]!==undefined)text(song[field],`Song ${field}`,field==='mixLayerBaseId'?IMPORT_LIMITS.idLength:IMPORT_LIMITS.titleLength);
  }
  for(const field of ['mixLayerSourceIds','mixLayerSourceTitles']){
    if(song[field]!==undefined){
      if(!Array.isArray(song[field])||song[field].length>MAX_SOUND_BITE_LAYERS)fail(`Song ${field} must be a list of no more than ${MAX_SOUND_BITE_LAYERS} items.`);
      for(const item of song[field] as unknown[])text(item,`Song ${field} item`,field==='mixLayerSourceIds'?IMPORT_LIMITS.idLength:IMPORT_LIMITS.titleLength,false);
    }
  }
  const layerStartValues=song.mixLayerStartSeconds;
  if(layerStartValues!==undefined){
    if(!Array.isArray(layerStartValues)||layerStartValues.length>MAX_SOUND_BITE_LAYERS)fail(`Song mixLayerStartSeconds must be a list of no more than ${MAX_SOUND_BITE_LAYERS} items.`);
    const startList=layerStartValues as unknown[];
    for(const seconds of startList){
      if(typeof seconds!=='number'||!Number.isFinite(seconds)||seconds<0)fail('Song mixLayerStartSeconds must contain nonnegative numbers.');
    }
    if(Array.isArray(song.mixLayerSourceIds)&&startList.length!==song.mixLayerSourceIds.length)fail('Song mixLayerStartSeconds must match its soundbite sources.');
  }
  const trimStarts=song.mixLayerTrimStartSeconds;
  const trimEnds=song.mixLayerTrimEndSeconds;
  for(const [field,values] of [['mixLayerTrimStartSeconds',trimStarts],['mixLayerTrimEndSeconds',trimEnds]] as const){
    if(values!==undefined){
      if(!Array.isArray(values)||values.length>MAX_SOUND_BITE_LAYERS)fail(`Song ${field} must be a list of no more than ${MAX_SOUND_BITE_LAYERS} items.`);
      const trimList=values as unknown[];
      for(const seconds of trimList){
        if(typeof seconds!=='number'||!Number.isFinite(seconds)||seconds<0)fail(`Song ${field} must contain nonnegative numbers.`);
      }
      if(Array.isArray(song.mixLayerSourceIds)&&trimList.length!==song.mixLayerSourceIds.length)fail(`Song ${field} must match its soundbite sources.`);
    }
  }
  if(Array.isArray(trimStarts)&&Array.isArray(trimEnds)){
    for(let index=0;index<Math.max(trimStarts.length,trimEnds.length);index++){
      const start=trimStarts[index]??0;
      const end=trimEnds[index]??0;
      if(end>0&&end<=start)fail('Song soundbite trim-out times must be later than their trim-in times.');
    }
  }
  const layerVolumeValues=song.mixLayerVolumes;
  if(layerVolumeValues!==undefined){
    if(!Array.isArray(layerVolumeValues)||layerVolumeValues.length>MAX_SOUND_BITE_LAYERS)fail(`Song mixLayerVolumes must be a list of no more than ${MAX_SOUND_BITE_LAYERS} items.`);
    const volumeList=layerVolumeValues as unknown[];
    for(const volume of volumeList){
      if(typeof volume!=='number'||!Number.isFinite(volume)||volume<0||volume>1)fail('Song mixLayerVolumes must contain values between 0 and 1.');
    }
    if(Array.isArray(song.mixLayerSourceIds)&&volumeList.length!==song.mixLayerSourceIds.length)fail('Song mixLayerVolumes must match its soundbite sources.');
  }
  if(song.mixCutSeconds!==undefined&&(typeof song.mixCutSeconds!=='number'||!Number.isFinite(song.mixCutSeconds)||song.mixCutSeconds<0))fail('Song mixCutSeconds must be a valid number.');
  if(song.mixCutTrack!==undefined&&!['main','background'].includes(String(song.mixCutTrack)))fail('Song mixCutTrack is not supported.');
  if(song.mixCutMode!==undefined&&!['halfway','natural_end'].includes(String(song.mixCutMode)))fail('Song mixCutMode is not supported.');
  if(song.mixAfterCut!==undefined&&!['stay','rise','fade'].includes(String(song.mixAfterCut)))fail('Song mixAfterCut is not supported.');
  for(const field of ['videoMixSourceIds','videoMixSourceTitles'] as const){
    const values=song[field];
    if(values!==undefined){
      if(!Array.isArray(values)||values.length>MAX_VIDEO_MIX_CLIPS)fail(`Song ${field} must be a list of no more than ${MAX_VIDEO_MIX_CLIPS} items.`);
      for(const item of values as unknown[])text(item,`Song ${field} item`,field==='videoMixSourceIds'?IMPORT_LIMITS.idLength:IMPORT_LIMITS.titleLength,false);
    }
  }
  if(Array.isArray(song.videoMixSourceIds)&&new Set(song.videoMixSourceIds).size!==song.videoMixSourceIds.length)fail('Song video mix source IDs cannot contain duplicates.');
  if(Array.isArray(song.videoMixSourceIds)&&Array.isArray(song.videoMixSourceTitles)&&song.videoMixSourceIds.length!==song.videoMixSourceTitles.length)fail('Song video mix source IDs and titles must have matching lengths.');
  if(song.videoMixAudioMode!==undefined&&!['silent','clips','soundtrack','blend'].includes(String(song.videoMixAudioMode)))fail('Song videoMixAudioMode is not supported.');
  if(song.videoMixSoundtrackSourceId!==undefined)text(song.videoMixSoundtrackSourceId,'Song video soundtrack source ID',IMPORT_LIMITS.idLength);
  for(const field of ['videoMixClipVolume','videoMixSoundtrackVolume']){
    if(song[field]!==undefined&&(typeof song[field]!=='number'||!Number.isFinite(song[field])||song[field]<0||song[field]>1))fail(`Song ${field} must be between 0 and 1.`);
  }
  for(const field of ['inPlaylist','published']){
    if(typeof song[field]!=='boolean')fail(`Song ${field} must be true or false.`);
  }
  for(const field of ['coverVideo','archived']){
    if(song[field]!==undefined&&typeof song[field]!=='boolean')fail(`Song ${field} must be true or false.`);
  }
  for(const field of ['mainVolume','sourceVolume','sourceStartSeconds','sourceEndSeconds','mixStartSeconds','mixInstrumentalVolume','mixSoundbiteVolume']){
    if(song[field]!==undefined&&(typeof song[field]!=='number'||!Number.isFinite(song[field])))fail(`Song ${field} must be a valid number.`);
    if(['mixInstrumentalVolume','mixSoundbiteVolume'].includes(field)&&song[field]!==undefined&&(Number(song[field])<0||Number(song[field])>1))fail(`Song ${field} must be between 0 and 1.`);
  }
  let mediaBytes=0;
  for(const slot of SONG_MEDIA_SLOTS){
    const filenameKey=`${slot}Name`;
    if(song[slot]===undefined){
      if(slot==='sourceAudio'||slot==='mixedAudio')continue;
      fail(`Song is missing its ${slot} media field.`);
    }
    mediaBytes+=validateSongMedia(song[slot],`Song “${id}”`,slot,song[filenameKey]??'');
  }
  return {id,mediaBytes};
}

export function validateTextBatch(files: Array<{ name: string; size: number }>) {
  if (files.length > IMPORT_LIMITS.textFileCount) fail(`Choose no more than ${IMPORT_LIMITS.textFileCount} text files at once.`);
  let totalBytes = 0;
  for (const file of files) {
    if (!/\.(md|txt)$/i.test(file.name)) fail(`${file.name}: choose a .md or .txt file.`);
    if (file.name.length > IMPORT_LIMITS.filenameLength) fail('A filename exceeds the allowed length.');
    if (!Number.isFinite(file.size) || file.size < 0 || file.size > IMPORT_LIMITS.textFileBytes) {
      fail(`${file.name}: each text file must be no larger than 5 MiB.`);
    }
    totalBytes += file.size;
  }
  if (totalBytes > IMPORT_LIMITS.totalTextBytes) fail('The selected text files exceed the 20 MiB total import limit.');
}

export function validateTextContent(content: string, name: string) {
  if (new TextEncoder().encode(content).byteLength > IMPORT_LIMITS.textFileBytes) {
    fail(`${name}: the decoded text exceeds the 5 MiB limit.`);
  }
}

export function validateBackup(raw: string): WorkspaceData&{songs?:BackupSong[];mixerDraft?:MixerDraft} {
  validateBackupSize(new TextEncoder().encode(raw).byteLength);
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return fail('This file is not valid JSON.');
  }
  const parsedData = record(parsed, 'This JSON');
  const version=parsedData.formatVersion;
  if (parsedData.application !== 'Aquifer' || (version !== 1 && version !== 2 && version !== 3)) {
    fail('This file is not a recognized CODETRY backup version.');
  }
  const keys = ['references', 'books', 'socials', 'preservedImports'] as const;
  for (const key of keys) {
    if (!Array.isArray(parsedData[key])) fail(`The backup is missing a valid “${key}” collection.`);
  }
  if((version===2||version===3)&&!Array.isArray(parsedData.songs))fail('The backup is missing a valid “songs” collection.');
  if(parsedData.songs!==undefined&&!Array.isArray(parsedData.songs))fail('The backup songs collection must be a list.');
  if(parsedData.mixerDraft!==undefined)validateMixerDraft(parsedData.mixerDraft);
  if(version===3&&!Array.isArray(parsedData.kittEntries))fail('The backup is missing a valid “kittEntries” collection.');
  if(parsedData.kittEntries!==undefined&&!Array.isArray(parsedData.kittEntries))fail('The backup KITT conversation collection must be a list.');
  const data = parsedData as unknown as WorkspaceData&{songs?:BackupSong[];mixerDraft?:MixerDraft};
  const recordCount = keys.reduce((count, key) => count + data[key].length, 0);
  const songs=data.songs??[];
  const kittEntries=data.kittEntries??[];
  if (recordCount+songs.length+kittEntries.length > IMPORT_LIMITS.backupRecords) fail(`Backups may contain no more than ${IMPORT_LIMITS.backupRecords.toLocaleString()} records.`);

  const ids = new Set<string>();
  const records: Array<[string, unknown]> = [
    ...data.references.map((item) => ['reference', item] as [string, unknown]),
    ...data.books.map((item) => ['book', item] as [string, unknown]),
    ...data.socials.map((item) => ['social draft', item] as [string, unknown]),
    ...data.preservedImports.map((item) => ['preserved import', item] as [string, unknown]),
  ];
  for (const [label, item] of records) {
    const row = record(item, label);
    const id = text(row.id, `${label} ID`, IMPORT_LIMITS.idLength, false);
    if (ids.has(id)) fail(`The backup contains duplicate ID “${id}”. Nothing was imported.`);
    ids.add(id);
    if (label === 'reference') validateReference(row);
    if (label === 'book') validateBook(row);
    if (label === 'social draft') validateSocial(row);
    if (label === 'preserved import') validatePreservedImport(row);
  }
  const songIds=new Set<string>();
  let mediaBytes=0;
  for(const song of songs){
    const result=validateSong(song);
    if(songIds.has(result.id))fail(`The backup contains duplicate song ID “${result.id}”. Nothing was imported.`);
    songIds.add(result.id);
    mediaBytes+=result.mediaBytes;
    if(mediaBytes>IMPORT_LIMITS.songMediaBytes)fail('Song media exceeds the 50 MiB backup limit. Nothing was imported.');
  }
  const kittIds=new Set<string>();
  for(const [index,entry] of kittEntries.entries()){
    const validated=validateKittEntry(entry,index);
    if(kittIds.has(validated.id))fail(`The backup contains duplicate KITT entry ID “${validated.id}”. Nothing was imported.`);
    kittIds.add(validated.id);
  }
  return data;
}

function validateMixerDraft(value:unknown):MixerDraft{
  const draft=record(value,'Mixer draft');
  text(draft.instrumentalId,'Mixer draft instrumental ID',IMPORT_LIMITS.idLength);
  if(!Array.isArray(draft.soundbiteIds)||draft.soundbiteIds.length>MAX_SOUND_BITE_LAYERS)fail(`Mixer draft soundbite IDs must be a list of no more than ${MAX_SOUND_BITE_LAYERS} items.`);
  const soundbiteIds=draft.soundbiteIds as unknown[];
  for(const id of soundbiteIds)text(id,'Mixer draft soundbite ID',IMPORT_LIMITS.idLength,false);
  if(new Set(soundbiteIds).size!==soundbiteIds.length)fail('Mixer draft soundbite IDs cannot contain duplicates.');
  if(draft.instrumentalId&&soundbiteIds.includes(draft.instrumentalId))fail('Mixer draft cannot use the instrumental as a soundbite.');
  const starts=record(draft.layerStartSeconds,'Mixer draft clip start times');
  const startEntries=Object.entries(starts);
  if(startEntries.length>MAX_SOUND_BITE_LAYERS)fail(`Mixer draft clip start times cannot contain more than ${MAX_SOUND_BITE_LAYERS} items.`);
  for(const [id,seconds] of startEntries){
    text(id,'Mixer draft clip start ID',IMPORT_LIMITS.idLength,false);
    if(!soundbiteIds.includes(id))fail('Mixer draft clip start times must match selected soundbites.');
    if(typeof seconds!=='number'||!Number.isFinite(seconds)||seconds<0||seconds>86400)fail('Mixer draft clip start times must be valid nonnegative seconds.');
  }
  const trimStarts=draft.soundbiteTrimStartSeconds===undefined?{}:record(draft.soundbiteTrimStartSeconds,'Mixer draft soundbite trim-in times');
  const trimEnds=draft.soundbiteTrimEndSeconds===undefined?{}:record(draft.soundbiteTrimEndSeconds,'Mixer draft soundbite trim-out times');
  for(const [label,values] of [['trim-in',trimStarts],['trim-out',trimEnds]] as const){
    const entries=Object.entries(values);
    if(entries.length>MAX_SOUND_BITE_LAYERS)fail(`Mixer draft soundbite ${label} times cannot contain more than ${MAX_SOUND_BITE_LAYERS} items.`);
    for(const [id,seconds] of entries){
      text(id,`Mixer draft soundbite ${label} ID`,IMPORT_LIMITS.idLength,false);
      if(!soundbiteIds.includes(id))fail(`Mixer draft soundbite ${label} times must match selected soundbites.`);
      if(typeof seconds!=='number'||!Number.isFinite(seconds)||seconds<0||seconds>86400)fail(`Mixer draft soundbite ${label} times must be valid nonnegative seconds.`);
    }
  }
  for(const rawId of soundbiteIds){
    const id=text(rawId,'Mixer draft soundbite ID',IMPORT_LIMITS.idLength,false);
    const start=trimStarts[id]===undefined?0:Number(trimStarts[id]);
    const end=trimEnds[id]===undefined?0:Number(trimEnds[id]);
    if(end>0&&end<=start)fail('Mixer draft soundbite trim-out times must be later than their trim-in times.');
  }
  for(const field of ['instrumentalVolume','soundbiteVolume'] as const){
    const volume=draft[field];
    if(typeof volume!=='number'||!Number.isFinite(volume)||volume<0||volume>1)fail(`Mixer draft ${field} must be between 0 and 1.`);
  }
  if(draft.soundbiteVolumes!==undefined){
    const volumes=record(draft.soundbiteVolumes,'Mixer draft soundbite levels');
    const entries=Object.entries(volumes);
    if(entries.length>MAX_SOUND_BITE_LAYERS)fail(`Mixer draft soundbite levels cannot contain more than ${MAX_SOUND_BITE_LAYERS} items.`);
    for(const [id,volume] of entries){
      text(id,'Mixer draft soundbite level ID',IMPORT_LIMITS.idLength,false);
      if(!soundbiteIds.includes(id))fail('Mixer draft soundbite levels must match selected soundbites.');
      if(typeof volume!=='number'||!Number.isFinite(volume)||volume<0||volume>1)fail('Mixer draft soundbite levels must be between 0 and 1.');
    }
  }
  if(typeof draft.archiveSoundbitesAfterMix!=='boolean')fail('Mixer draft archive preference must be true or false.');
  if(draft.videoClipIds!==undefined){
    if(!Array.isArray(draft.videoClipIds)||draft.videoClipIds.length>MAX_VIDEO_MIX_CLIPS)fail(`Mixer draft video clip IDs must be a list of no more than ${MAX_VIDEO_MIX_CLIPS} items.`);
    const videoClipIds=draft.videoClipIds as unknown[];
    for(const id of videoClipIds)text(id,'Mixer draft video clip ID',IMPORT_LIMITS.idLength,false);
    if(new Set(videoClipIds).size!==videoClipIds.length)fail('Mixer draft video clip IDs cannot contain duplicates.');
  }
  if(draft.videoSequence!==undefined){
    if(!Array.isArray(draft.videoSequence)||draft.videoSequence.length>MAX_VIDEO_MIX_CLIPS)fail(`Mixer draft video sequence must contain no more than ${MAX_VIDEO_MIX_CLIPS} segments.`);
    const sequence=draft.videoSequence as unknown[];
    const sequenceIds:string[]=[];
    for(const rawSegment of sequence){
      const segment=record(rawSegment,'Mixer draft video sequence segment');
      const id=text(segment.id,'Mixer draft video sequence ID',IMPORT_LIMITS.idLength,false);
      text(segment.clipId,'Mixer draft video sequence clip ID',IMPORT_LIMITS.idLength,false);
      sequenceIds.push(id);
      for(const field of ['startSeconds','endSeconds'] as const){
        const seconds=segment[field];
        if(typeof seconds!=='number'||!Number.isFinite(seconds)||seconds<0||seconds>86400)fail(`Mixer draft video segment ${field} must be valid nonnegative seconds.`);
      }
      if((segment.endSeconds as number)>0&&(segment.endSeconds as number)<=(segment.startSeconds as number))fail('Mixer draft video segment out point must be later than its in point.');
    }
    if(new Set(sequenceIds).size!==sequenceIds.length)fail('Mixer draft video sequence IDs cannot contain duplicates.');
  }
  if(draft.videoAudioMode!==undefined&&!['silent','clips','soundtrack','blend'].includes(String(draft.videoAudioMode)))fail('Mixer draft video audio mode is not supported.');
  if(draft.videoSoundtrackId!==undefined)text(draft.videoSoundtrackId,'Mixer draft video soundtrack ID',IMPORT_LIMITS.idLength);
  for(const field of ['videoClipVolume','videoSoundtrackVolume']){
    if(draft[field]!==undefined&&(typeof draft[field]!=='number'||!Number.isFinite(draft[field])||draft[field]<0||draft[field]>1))fail(`Mixer draft ${field} must be between 0 and 1.`);
  }
  if(draft.videoTitle!==undefined)text(draft.videoTitle,'Mixer draft video title',IMPORT_LIMITS.titleLength);
  return draft as unknown as MixerDraft;
}

export type BackupMediaSelection = {
  scope: 'selected-media';
  includedTrackCount: number;
  excludedTrackCount: number;
  totalLibraryTrackCount: number;
  selectedAlbums?: string[];
};

export type BackupPreview = {
  backupBytes: number;
  mediaBytes: number;
  referenceCount: number;
  bookCount: number;
  socialDraftCount: number;
  acceptedDecisionCount: number;
  priorReviewHistoryCount: number;
  kittEntryCount:number;
  mediaSelection?: BackupMediaSelection;
  songs: Array<{
    id: string;
    title: string;
    mediaFiles: Array<{ slot: string; filename: string; bytes: number }>;
  }>;
};

const PREVIEW_MEDIA_SLOTS = [
  ['audio', 'Audio'],
  ['cover', 'Cover art'],
  ['video', 'Video'],
  ['sourceAudio', 'Source audio'],
  ['mixedAudio', 'Mixed audio'],
] as const;

export function buildBackupPreview(data: WorkspaceData&{songs?:BackupSong[]}, backupBytes: number): BackupPreview {
  const contentRecords = [...data.references, ...data.books, ...data.socials];
  const songs = (data.songs ?? []).map((song) => {
    const mediaFiles = PREVIEW_MEDIA_SLOTS.flatMap(([slot, label]) => {
      const media = song[slot];
      if (!media) return [];
      const padding = media.data.endsWith('==') ? 2 : media.data.endsWith('=') ? 1 : 0;
      return [{ slot: label, filename: media.name, bytes: media.data.length * 3 / 4 - padding }];
    });
    return { id: song.id, title: song.title || 'Untitled song', mediaFiles };
  });
  return {
    backupBytes,
    mediaBytes: songs.reduce((total, song) => total + song.mediaFiles.reduce((sum, file) => sum + file.bytes, 0), 0),
    referenceCount: data.references.length,
    bookCount: data.books.length,
    socialDraftCount: data.socials.length,
    acceptedDecisionCount: contentRecords.filter((item) => item.material?.kind === 'accepted').length,
    priorReviewHistoryCount: contentRecords.filter((item) => (item.reviewHistory?.length ?? 0) > 0).length,
    kittEntryCount:data.kittEntries?.length??0,
    songs,
  };
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (isRecord(value)) {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function reviewDetails(value: unknown): unknown {
  if (!isRecord(value)) return undefined;
  const material = isRecord(value.material) ? value.material : undefined;
  const localRegister = isRecord(value.localRegister) ? value.localRegister : undefined;
  return {
    acceptedReview: material?.kind === 'accepted'
      ? { review: material.review, acceptedText: material.acceptedText }
      : undefined,
    reviewHistory: value.reviewHistory,
    localRegisterReview: localRegister?.review,
  };
}

function recordTypeLabel(collection: Exclude<keyof WorkspaceData, 'kittEntries'>): string {
  const labels: Record<Exclude<keyof WorkspaceData, 'kittEntries'>, string> = {
    references: 'Reference',
    books: 'Book draft',
    socials: 'Social draft',
    preservedImports: 'Preserved import',
  };
  return labels[collection];
}

export type ImportPlan = { additions: Partial<WorkspaceData>; skipped: number };

export function planWorkspaceImport(
  incoming: Partial<WorkspaceData>,
  existing: WorkspaceData,
): ImportPlan {
  const byId = new Map<string, { collection: keyof WorkspaceData; value: unknown }>();
  for (const collection of ['references', 'books', 'socials', 'preservedImports'] as const) {
    for (const value of existing[collection]) byId.set(value.id, { collection, value });
  }
  const additions: Partial<WorkspaceData> = {};
  let skipped = 0;
  const incomingIds = new Set<string>();
  for (const collection of ['references', 'books', 'socials', 'preservedImports'] as const) {
    const values = incoming[collection] ?? [];
    for (const value of values) {
      if (incomingIds.has(value.id)) fail(`The backup contains duplicate ID “${value.id}”. Nothing was imported.`);
      incomingIds.add(value.id);
      const match = byId.get(value.id);
      if (match) {
        if (match.collection !== collection || canonical(match.value) !== canonical(value)) {
          const label = recordTypeLabel(collection);
          if (match.collection === collection
            && canonical(reviewDetails(match.value)) !== canonical(reviewDetails(value))) {
            fail(`A saved review on ${label.toLowerCase()} “${value.id}” differs from this backup. No backup records were restored.`);
          }
          fail(`${label} “${value.id}” conflicts with an existing record. No backup records were restored.`);
        }
        skipped++;
        continue;
      }
      (additions[collection] ??= []).push(value as never);
    }
  }
  return { additions, skipped };
}
