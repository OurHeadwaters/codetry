import type { SongProject } from './content-repository';

export type FailedMediaUpload={id:string;file:File;song:SongProject;error?:string};

const DB_NAME='aquifer-failed-media-uploads';
const DB_VERSION=1;
const STORE_NAME='uploads';
let failedUploads:FailedMediaUpload[]=[];
const listeners=new Set<()=>void>();
let storageQueue=Promise.resolve();

export function getFailedMediaUploads(){
  return failedUploads;
}

export function subscribeToFailedMediaUploads(listener:()=>void){
  listeners.add(listener);
  return ()=>listeners.delete(listener);
}

function publish(next:FailedMediaUpload[]){
  failedUploads=next;
  for(const listener of listeners)listener();
}

type StoredFailedMediaUpload={id:string;file:Blob;fileName:string;fileType:string;song:SongProject;error?:string};

function isMp4Upload(upload:{file:Blob;fileName?:string}){
  const type=upload.file.type||'';
  const name=upload.fileName??('name' in upload.file?String(upload.file.name||''):'');
  return type==='video/mp4'||name.toLowerCase().endsWith('.mp4');
}

function reviveStoredUpload(raw:StoredFailedMediaUpload):FailedMediaUpload|null{
  if(!raw||typeof raw.id!=='string'||!raw.file)return null;
  const name=raw.fileName||('name' in raw.file?String(raw.file.name||''):'')||raw.song?.videoName||'video.mp4';
  const type=raw.fileType||raw.file.type||'';
  if(type!=='video/mp4'&&!name.toLowerCase().endsWith('.mp4'))return null;
  let file:File;
  if(typeof File!=='undefined'){
    file=new File([raw.file],name,{type:type||'video/mp4'});
  }else{
    file=raw.file as File;
    try{Object.defineProperty(file,'name',{value:name,configurable:true});}catch{}
  }
  return {id:raw.id,file,song:raw.song,error:raw.error};
}

function queueStorageOperation<T>(operation:()=>Promise<T>):Promise<T>{
  const result=storageQueue.then(operation,operation);
  storageQueue=result.then(()=>undefined,()=>undefined);
  return result;
}

function openDb():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    if(typeof indexedDB==='undefined'){
      reject(new Error('Local browser storage is unavailable.'));
      return;
    }
    const request=indexedDB.open(DB_NAME,DB_VERSION);
    request.onupgradeneeded=()=>{
      if(!request.result.objectStoreNames.contains(STORE_NAME)){
        request.result.createObjectStore(STORE_NAME,{keyPath:'id'});
      }
    };
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error??new Error('Failed uploads could not be opened.'));
  });
}

function runStorageRequest<T>(mode:IDBTransactionMode,action:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
  return openDb().then(db=>new Promise((resolve,reject)=>{
    let tx:IDBTransaction;
    try{tx=db.transaction(STORE_NAME,mode);}catch(error){db.close();reject(error);return;}
    let request:IDBRequest<T>;
    try{request=action(tx.objectStore(STORE_NAME));}catch(error){db.close();reject(error);return;}
    let result:T;
    let failure:unknown;
    request.onsuccess=()=>{result=request.result;};
    request.onerror=()=>{failure=request.error??new Error('Failed-upload storage request failed.');};
    tx.oncomplete=()=>{db.close();resolve(result);};
    tx.onerror=()=>{failure??=tx.error??new Error('Failed-upload storage transaction failed.');};
    tx.onabort=()=>{db.close();reject(failure??tx.error??new Error('Failed-upload storage transaction was rolled back.'));};
  }));
}

export async function loadFailedMediaUploads():Promise<void>{
  await queueStorageOperation(async()=>{
    const stored=await runStorageRequest<StoredFailedMediaUpload[]>('readonly',store=>store.getAll());
    const restored=stored.map(reviveStoredUpload).filter((upload):upload is FailedMediaUpload=>upload!==null);
    const inMemoryMp3=failedUploads.filter(upload=>!isMp4Upload(upload));
    if(restored.length===0
      &&inMemoryMp3.length===failedUploads.length
      &&inMemoryMp3.every((upload,index)=>upload===failedUploads[index]))return;
    publish([...inMemoryMp3,...restored]);
  });
}

export async function keepFailedMediaUpload(upload:FailedMediaUpload):Promise<boolean>{
  publish(failedUploads.some(item=>item.id===upload.id)
    ?failedUploads.map(item=>item.id===upload.id?upload:item)
    :[...failedUploads,upload]);
  if(!isMp4Upload(upload))return true;
  const record:StoredFailedMediaUpload={
    id:upload.id,
    file:upload.file,
    fileName:upload.file.name||upload.song.videoName||'video.mp4',
    fileType:upload.file.type||'video/mp4',
    song:upload.song,
    error:upload.error,
  };
  try{
    await queueStorageOperation(()=>runStorageRequest<IDBValidKey>('readwrite',store=>store.put(record)));
    return true;
  }catch{
    return false;
  }
}

export async function removeFailedMediaUpload(uploadId:string):Promise<boolean>{
  const wasPersisted=failedUploads.some(upload=>upload.id===uploadId&&isMp4Upload(upload));
  publish(failedUploads.filter(upload=>upload.id!==uploadId));
  if(!wasPersisted)return true;
  try{
    await queueStorageOperation(()=>runStorageRequest<undefined>('readwrite',store=>store.delete(uploadId)));
    return true;
  }catch{
    return false;
  }
}

export async function clearFailedMediaUploads():Promise<void>{
  publish([]);
  await queueStorageOperation(()=>runStorageRequest<undefined>('readwrite',store=>store.clear()));
}
