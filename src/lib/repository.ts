import { planWorkspaceImport } from './import-validation.ts';
import { contentRepository, restoreBackupSong, type BackupSong, type KittEntry, type MixerDraft, type SongProject } from './content-repository.ts';
import { IMPORT_LIMITS } from './import-validation.ts';

export type MaterialReview = { reviewer:string; reviewedAt:string; note?:string };
export type MaterialReviewSnapshot = MaterialReview & { acceptedText?:string };
export type RootAtlasLocalStatus = 'draft'|'unresolved'|'refused'|'accepted';
export type RootAtlasRootMetadata = {
  rootId:string;
  version:string;
  sourceReferenceId:string;
  sourceBoundary:string;
};
export type RootAtlasLocalMetadata = {
  rootId:string;
  rootVersion:string;
  rootReferenceId:string;
  communityId:string;
  communityName:string;
  name:string;
  status:RootAtlasLocalStatus;
  review?:MaterialReview;
  syntheticFixture?:boolean;
};
export type MaterialClassification =
  | { kind:'source'|'interpretation'|'proposal'; sourceIds:string[]; review?:never }
  | { kind:'accepted'; sourceIds:[string,...string[]]; review:MaterialReview; acceptedText?:string };
export type ReferenceNote = { id:string; title:string; content:string; tags:string[]; sourceFilename:string; createdAt:string; updatedAt:string; material?:MaterialClassification; reviewHistory?:MaterialReviewSnapshot[]; rootRecord?:RootAtlasRootMetadata; localRegister?:RootAtlasLocalMetadata };
export type BookDraft = { id:string; title:string; description:string; content:string; status:'draft'|'in-progress'|'ready'; createdAt:string; updatedAt:string; sourceWorkId?:string; sourcePath?:string; sourceZone?:string; sourceStatus?:string; material?:MaterialClassification; reviewHistory?:MaterialReviewSnapshot[] };
export type SocialDraft = { id:string; title:string; platform:string; content:string; status:'draft'|'ready'|'published'; sourceId:string|null; createdAt:string; updatedAt:string; material?:MaterialClassification; reviewHistory?:MaterialReviewSnapshot[] };
export type PreservedImport = { id:string; filename:string; raw:string; reason:string; createdAt:string };
export type WorkspaceData = { references:ReferenceNote[]; books:BookDraft[]; socials:SocialDraft[]; preservedImports:PreservedImport[]; kittEntries?:KittEntry[] };
export type DeletedMaterial =
  | { id:string; kind:'reference'; originalId:string; deletedAt:string; item:ReferenceNote }
  | { id:string; kind:'book'; originalId:string; deletedAt:string; item:BookDraft }
  | { id:string; kind:'social'; originalId:string; deletedAt:string; item:SocialDraft };
export function hasMaterialReviewHistory(
  material:MaterialClassification|undefined,
  reviewHistory:MaterialReviewSnapshot[]|undefined,
):boolean{
  return material?.kind==='accepted'||(reviewHistory?.length??0)>0;
}
export type WorkspaceMaterialKind = 'reference'|'book'|'social';
export type WorkspaceMaterial = {
  id:string;
  kind:WorkspaceMaterialKind|'headwaters-work'|'unresolved';
  title:string;
  materialKind:string;
  content:string;
  updatedAt:string;
  rootId?:string;
  rootVersion?:string;
  sourceCitation?:string;
  communityId?:string;
  communityName?:string;
  localRegisterName?:string;
  localStatus?:RootAtlasLocalStatus;
};
export type WorkspaceRecord = WorkspaceMaterial & { kind:WorkspaceMaterialKind };
export type RelatedMaterial = WorkspaceMaterial & { relation:'source'|'derivative'; targetId:string };
export type RootAtlasContext = {
  sourceGround:ReferenceNote;
  rootRecord:ReferenceNote;
  localEntries:ReferenceNote[];
};
export type MaterialLineageNode = {
  key:string;
  material:WorkspaceMaterial;
  relation:'root'|'source'|'derivative';
  children:MaterialLineageNode[];
  cycle?:boolean;
  repeated?:boolean;
};

/** Return the accepted review that will be superseded by a classification change. */
export function materialReviewToRetain(
  previous:MaterialClassification|undefined,
  next:MaterialClassification|undefined,
  currentText?:string,
):MaterialReviewSnapshot|undefined{
  if(previous?.kind!=='accepted')return undefined;
  const sameDecision=next?.kind==='accepted'
    &&previous.review.reviewer===next.review.reviewer
    &&previous.review.reviewedAt.slice(0,10)===next.review.reviewedAt.slice(0,10)
    &&previous.review.note===next.review.note
    &&previous.sourceIds.length===next.sourceIds.length
    &&previous.sourceIds.every((id,index)=>id===next.sourceIds[index]);
  if(sameDecision)return undefined;
  const acceptedText=previous.acceptedText??currentText;
  return acceptedText===undefined?previous.review:{...previous.review,acceptedText};
}

/** Attach the text accepted by this decision without overwriting an unchanged decision's snapshot. */
export function withAcceptedTextSnapshot(
  previous:MaterialClassification|undefined,
  next:Extract<MaterialClassification,{kind:'accepted'}>,
  currentText:string,
):Extract<MaterialClassification,{kind:'accepted'}>{
  const unchanged=previous?.kind==='accepted'&&materialReviewToRetain(previous,next,currentText)===undefined;
  return {...next,acceptedText:unchanged?(previous.acceptedText??currentText):currentText};
}

/** Preserve a superseded accepted review when the classified decision changes. */
export function nextMaterialReviewHistory(
  previous:MaterialClassification|undefined,
  history:MaterialReviewSnapshot[]|undefined,
  next:MaterialClassification|undefined,
  currentText?:string,
):MaterialReviewSnapshot[]|undefined{
  const entries=history??[];
  const reviewToRetain=materialReviewToRetain(previous,next,currentText);
  return reviewToRetain?[...entries,reviewToRetain]:entries.length?entries:undefined;
}

/** Return prior and current accepted reviews in chronological order for display. */
export function orderedMaterialReviews(history:MaterialReviewSnapshot[]|undefined,material:MaterialClassification|undefined):MaterialReviewSnapshot[]{
  const entries=[...(history??[]),...(material?.kind==='accepted'?[{...material.review,...(material.acceptedText!==undefined?{acceptedText:material.acceptedText}:{})}]:[])];
  return entries.map((review,index)=>({review,index})).sort((a,b)=>{
    const timeDifference=Date.parse(a.review.reviewedAt)-Date.parse(b.review.reviewedAt);
    return Number.isFinite(timeDifference)&&timeDifference!==0?timeDifference:a.index-b.index;
  }).map(({review})=>review);
}

export const BACKUP_VERSION = 3;
const DB_NAME = 'aquifer-local';
const DB_VERSION = 2;
const TABLES = ['references','books','socials','preservedImports'] as const;
const RECOVERY_TABLE='recovery';
type Table = typeof TABLES[number] | typeof RECOVERY_TABLE;
type ReviewFields = { content:string; material?:MaterialClassification; reviewHistory?:MaterialReviewSnapshot[] };
export class MaterialReviewConflictError extends Error {
  constructor(){
    super('This draft or its review changed in another tab. Reload the saved version before making another change.');
    this.name='MaterialReviewConflictError';
  }
}
function openDb():Promise<IDBDatabase> {
  return new Promise((resolve,reject)=>{
    if (!('indexedDB' in window)) { reject(new Error('IndexedDB is unavailable in this browser.')); return; }
    const request=indexedDB.open(DB_NAME,DB_VERSION);
    request.onupgradeneeded=()=>{ const db=request.result; for(const table of [...TABLES,RECOVERY_TABLE]) if(!db.objectStoreNames.contains(table)) db.createObjectStore(table,{keyPath:'id'}); };
    request.onsuccess=()=>resolve(request.result); request.onerror=()=>reject(request.error??new Error('Could not open local storage.'));
  });
}
async function transaction<T>(table:Table, mode:IDBTransactionMode, run:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T> {
  const db=await openDb();
  return new Promise((resolve,reject)=>{
    let tx:IDBTransaction;
    try{tx=db.transaction(table,mode);}catch(error){reject(error);return;}
    let request:IDBRequest<T>|undefined;
    let requestError:unknown;
    let settled=false;
    const rejectOnce=(error:unknown)=>{if(settled)return;settled=true;reject(error);};
    tx.oncomplete=()=>{if(settled)return;if(!request){rejectOnce(new Error('Local storage request was not created.'));return;}settled=true;resolve(request.result);};
    tx.onerror=()=>{requestError??=tx.error??new Error('Local storage transaction failed.');};
    tx.onabort=()=>rejectOnce(requestError??tx.error??new Error('Local storage transaction was cancelled.'));
    try{
      request=run(tx.objectStore(table));
      request.onerror=()=>{requestError=request?.error??new Error('Local storage request failed.');};
    }catch(error){
      requestError=error;
      rejectOnce(error);
      try{tx.abort();}catch{}
    }
  });
}
const all=<T>(table:Table)=>transaction<T[]>(table,'readonly',s=>s.getAll());
const put=<T extends {id:string}>(table:Table,value:T)=>transaction<IDBValidKey>(table,'readwrite',s=>s.put(value));
const remove=(table:Table,id:string)=>transaction<undefined>(table,'readwrite',s=>s.delete(id));
const clearTable=(table:Table)=>transaction<undefined>(table,'readwrite',s=>s.clear());
async function saveMaterialReview<T extends {id:string;updatedAt:string}&ReviewFields>(
  table:'references'|'books'|'socials',
  value:T,
  expected:ReviewFields,
):Promise<void>{
  const db=await openDb();
  await new Promise<void>((resolve,reject)=>{
    let tx:IDBTransaction;
    try{tx=db.transaction(table,'readwrite');}catch(error){reject(error);return;}
    const store=tx.objectStore(table);
    let failure:unknown;
    tx.oncomplete=()=>failure?reject(failure):resolve();
    tx.onerror=()=>{failure??=tx.error??new Error('The review could not be saved.');};
    tx.onabort=()=>reject(failure??tx.error??new Error('The review could not be saved.'));
    const lookup=store.get(value.id);
    lookup.onerror=()=>{failure=lookup.error??new Error('The saved review could not be checked.');};
    lookup.onsuccess=()=>{
      const current=lookup.result as T|undefined;
      if(!current){failure=new Error('This saved item is no longer available. Reload the workspace before trying again.');tx.abort();return;}
      const matchesExpected=current.content===expected.content
        &&JSON.stringify(current.material)===JSON.stringify(expected.material)
        &&JSON.stringify(current.reviewHistory)===JSON.stringify(expected.reviewHistory);
      if(!matchesExpected){failure=new MaterialReviewConflictError();tx.abort();return;}
      const request=store.put({...current,material:value.material,reviewHistory:value.reviewHistory,updatedAt:value.updatedAt});
      request.onerror=()=>{failure=request.error??new Error('The review could not be saved.');};
    };
  });
}
async function saveMaterial<T extends {id:string}&ReviewFields>(table:'references'|'books'|'socials',value:T):Promise<IDBValidKey>{
  const db=await openDb();
  return await new Promise<IDBValidKey>((resolve,reject)=>{
    let tx:IDBTransaction;
    try{tx=db.transaction(table,'readwrite');}catch(error){reject(error);return;}
    const store=tx.objectStore(table);
    let savedId:IDBValidKey|undefined;
    let failure:unknown;
    tx.oncomplete=()=>failure?reject(failure):savedId===undefined?reject(new Error('The saved item could not be confirmed.')):resolve(savedId);
    tx.onerror=()=>{failure??=tx.error??new Error('The item could not be saved.');};
    tx.onabort=()=>reject(failure??tx.error??new Error('The item could not be saved.'));
    const lookup=store.get(value.id);
    lookup.onerror=()=>{failure=lookup.error??new Error('The saved item could not be checked.');};
    lookup.onsuccess=()=>{
      const current=lookup.result as T|undefined;
      const saved=store.put(current
        ?{...value,material:current.material,reviewHistory:current.reviewHistory}
        :value);
      saved.onsuccess=()=>{savedId=saved.result;};
      saved.onerror=()=>{failure=saved.error??new Error('The item could not be saved.');};
    };
  });
}
async function moveMaterialToRecovery(kind:WorkspaceMaterialKind,id:string):Promise<void>{
  const db=await openDb();
  await new Promise<void>((resolve,reject)=>{
    const sourceTable=kind==='reference'?'references':kind==='book'?'books':'socials';
    const tx=db.transaction([sourceTable,RECOVERY_TABLE],'readwrite');
    const source=tx.objectStore(sourceTable);
    const lookup=source.get(id);
    let failure:Error|undefined;
    tx.oncomplete=()=>{db.close();failure?reject(failure):resolve();};
    tx.onerror=()=>{failure??=tx.error??new Error('The item could not be moved to recovery.');};
    tx.onabort=()=>{db.close();reject(failure??tx.error??new Error('The item could not be moved to recovery.'));};
    lookup.onerror=()=>{failure=lookup.error??new Error('The saved item could not be read.');};
    lookup.onsuccess=()=>{
      if(!lookup.result){failure=new Error('This saved item is no longer available.');tx.abort();return;}
      const entry={id:`${kind}:${id}`,kind,originalId:id,deletedAt:timestamp(),item:lookup.result};
      tx.objectStore(RECOVERY_TABLE).put(entry);
      source.delete(id);
    };
  });
}
async function confirmMoveMaterialToRecovery(
  kind:WorkspaceMaterialKind,
  id:string,
  expectedCitations:RelatedMaterial[],
):Promise<{moved:boolean;dependents:RelatedMaterial[]}>{
  const db=await openDb();
  return await new Promise<{moved:boolean;dependents:RelatedMaterial[]}>((resolve,reject)=>{
    const tables=[RECOVERY_TABLE,'references','books','socials'] as const;
    let tx:IDBTransaction;
    try{tx=db.transaction(tables,'readwrite');}catch(error){db.close();reject(error);return;}
    let failure:Error|undefined;
    let result:{moved:boolean;dependents:RelatedMaterial[]}|undefined;
    const rows:{references:ReferenceNote[];books:BookDraft[];socials:SocialDraft[]}={references:[],books:[],socials:[]};
    const sourceTable=kind==='reference'?'references':kind==='book'?'books':'socials';
    tx.oncomplete=()=>{db.close();if(failure)reject(failure);else if(result)resolve(result);else reject(new Error('The delete confirmation could not be completed.'));};
    tx.onerror=()=>{failure??=tx.error??new Error('The delete confirmation could not be completed.');};
    tx.onabort=()=>{db.close();reject(failure??tx.error??new Error('The delete confirmation was cancelled.'));};
    let remaining=3;
    const finishCheck=()=>{
      if(--remaining!==0)return;
      const data:WorkspaceData={references:rows.references??[],books:rows.books??[],socials:rows.socials??[],preservedImports:[]};
      const dependents=materialsCiting(data,kind,id);
      const signature=(items:RelatedMaterial[])=>JSON.stringify(items.map(item=>[item.kind,item.id,item.title]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
      if(signature(dependents)!==signature(expectedCitations)){
        result={moved:false,dependents};
        return;
      }
      const source=(sourceTable==='references'?rows.references:sourceTable==='books'?rows.books:rows.socials).find(item=>item.id===id);
      if(!source){failure=new Error('This saved item is no longer available.');tx.abort();return;}
      const entry={id:`${kind}:${id}`,kind,originalId:id,deletedAt:timestamp(),item:source};
      tx.objectStore(RECOVERY_TABLE).put(entry);
      tx.objectStore(sourceTable).delete(id);
      result={moved:true,dependents};
    };
    for(const table of ['references','books','socials'] as const){
      const request=tx.objectStore(table).getAll();
      request.onerror=()=>{failure=request.error as Error??new Error('Saved citations could not be checked.');};
      request.onsuccess=()=>{
        if(table==='references')rows.references=request.result as ReferenceNote[];
        else if(table==='books')rows.books=request.result as BookDraft[];
        else rows.socials=request.result as SocialDraft[];
        finishCheck();
      };
    }
  });
}
async function restoreMaterialFromRecovery(recoveryId:string):Promise<DeletedMaterial>{
  const db=await openDb();
  return await new Promise<DeletedMaterial>((resolve,reject)=>{
    const tx=db.transaction([RECOVERY_TABLE,'references','books','socials'],'readwrite');
    const recovery=tx.objectStore(RECOVERY_TABLE);
    let restored:DeletedMaterial|undefined;
    let failure:Error|undefined;
    tx.oncomplete=()=>{db.close();if(failure)reject(failure);else if(restored)resolve(restored);else reject(new Error('The recovery item could not be restored.'));};
    tx.onerror=()=>{failure??=tx.error??new Error('The recovery item could not be restored.');};
    tx.onabort=()=>{db.close();reject(failure??tx.error??new Error('The recovery item could not be restored.'));};
    const lookup=recovery.get(recoveryId);
    lookup.onerror=()=>{failure=lookup.error??new Error('The recovery item could not be read.');};
    lookup.onsuccess=()=>{
      const entry=lookup.result as DeletedMaterial|undefined;
      if(!entry){failure=new Error('This recovery item is no longer available.');tx.abort();return;}
      const table=entry.kind==='reference'?'references':entry.kind==='book'?'books':'socials';
      const destination=tx.objectStore(table);
      const existing=destination.get(entry.originalId);
      existing.onerror=()=>{failure=existing.error??new Error('The destination item could not be checked.');};
      existing.onsuccess=()=>{
        if(existing.result){failure=new Error('An item with this ID already exists. Keep it unchanged, or remove it before restoring.');tx.abort();return;}
        destination.add(entry.item);
        recovery.delete(entry.id);
        restored=entry;
      };
    };
  });
}
export const repository = {
  async load():Promise<WorkspaceData>{ const [references,books,socials,preservedImports]=await Promise.all([all<ReferenceNote>('references'),all<BookDraft>('books'),all<SocialDraft>('socials'),all<PreservedImport>('preservedImports')]); return {references,books,socials,preservedImports}; },
  loadDeletedMaterials:()=>all<DeletedMaterial>(RECOVERY_TABLE),
  saveReference:(v:ReferenceNote)=>saveMaterial('references',v),
  saveReferenceReview:(v:ReferenceNote,expected:ReviewFields)=>saveMaterialReview('references',v,expected),
  deleteReference:(id:string)=>remove('references',id),
  saveBook:(v:BookDraft)=>saveMaterial('books',v),
  saveBookReview:(v:BookDraft,expected:ReviewFields)=>saveMaterialReview('books',v,expected),
  deleteBook:(id:string)=>remove('books',id),
  saveSocial:(v:SocialDraft)=>saveMaterial('socials',v),
  saveSocialReview:(v:SocialDraft,expected:ReviewFields)=>saveMaterialReview('socials',v,expected),
  deleteSocial:(id:string)=>remove('socials',id),
  moveMaterialToRecovery:moveMaterialToRecovery,
  confirmMoveMaterialToRecovery,
  restoreMaterialFromRecovery:restoreMaterialFromRecovery,
  permanentlyDeleteRecoveredMaterial:(id:string)=>remove(RECOVERY_TABLE,id),
  preserveImport:(v:PreservedImport)=>put('preservedImports',v), deletePreservedImport:(id:string)=>remove('preservedImports',id),
  async clear(){await Promise.all([...TABLES.map(t=>clearTable(t)),clearTable(RECOVERY_TABLE),contentRepository.clear()]);},
  async importWorkspace(data:Partial<WorkspaceData>&{songs?:BackupSong[];mixerDraft?:MixerDraft},decodedSongs?:SongProject[]):Promise<{imported:number;skipped:number}>{
    // Decode all media before opening any write transaction so invalid media cannot
    // leave text records or other songs partially restored.
    const restoredSongs=decodedSongs??(data.songs??[]).map(restoreBackupSong);
    let kittSummary:{imported:number;skipped:number;addedIds:string[]}={imported:0,skipped:0,addedIds:[]};
    let mediaSummary:{imported:number;skipped:number;addedIds:string[]}={imported:0,skipped:0,addedIds:[]};
    let db:IDBDatabase|undefined;
    try{
      kittSummary=await contentRepository.importKittEntries(data.kittEntries??[]);
      mediaSummary=await contentRepository.importSongs(restoredSongs);
      const openedDb=await openDb();
      db=openedDb;
      const result=await new Promise<{imported:number;skipped:number}>((resolve,reject)=>{
      let tx:IDBTransaction;
      try{tx=openedDb.transaction([...TABLES],'readwrite');}catch(e){openedDb.close();reject(e);return;}
      const existing:WorkspaceData={references:[],books:[],socials:[],preservedImports:[]};
      let remaining=TABLES.length;
      let summary={imported:0,skipped:0};
      let settled=false;
      let failure:unknown;
      const rejectAndAbort=(error:unknown)=>{
        if(settled||failure)return;
        failure=error instanceof Error?error:new Error('The backup could not be restored atomically.');
        try{tx.abort();}catch{settled=true;openedDb.close();reject(failure);}
      };
      tx.oncomplete=()=>{if(settled)return;settled=true;openedDb.close();failure?reject(failure):resolve({imported:summary.imported+mediaSummary.imported+kittSummary.imported,skipped:summary.skipped+mediaSummary.skipped+kittSummary.skipped});};
      tx.onabort=()=>{if(settled)return;settled=true;openedDb.close();reject(failure??tx.error??new Error('The backup restore was rolled back.'));};
      tx.onerror=()=>{if(!failure)failure=tx.error??new Error('The backup restore was rolled back.');};
      for(const table of TABLES){
        const request=tx.objectStore(table).getAll();
        request.onsuccess=()=>{
          if(failure||settled)return;
          existing[table]=request.result as never;
          remaining--;
          if(remaining!==0)return;
          try{
            const plan=planWorkspaceImport(data,existing);
            summary={imported:Object.values(plan.additions).reduce((count,items)=>count+(items?.length??0),0),skipped:plan.skipped};
            for(const target of TABLES){
              const store=tx.objectStore(target);
              for(const item of plan.additions[target]??[]){
                const addRequest=store.add(item);
                addRequest.onerror=()=>rejectAndAbort(addRequest.error??new Error('A backup record could not be written.'));
              }
            }
          }catch(error){rejectAndAbort(error);}
        };
        request.onerror=()=>rejectAndAbort(request.error??new Error('Existing local records could not be checked.'));
      }
      });
      if(data.mixerDraft)await contentRepository.saveMixerDraft(data.mixerDraft);
      return result;
    }catch(error){
      db?.close();
      await Promise.allSettled([
        contentRepository.removeSongs(mediaSummary.addedIds),
        contentRepository.removeKittEntries(kittSummary.addedIds),
      ]);
      throw error;
    }
  },
};

export type RootAtlasLocalEntryInput = {
  id:string;
  communityId:string;
  communityName:string;
  name:string;
  interpretation:string;
  status:RootAtlasLocalStatus;
  review?:MaterialReview;
  syntheticFixture?:boolean;
  createdAt:string;
  updatedAt:string;
};

/** Save only a local register note; source-ground and root records are read-only inputs here. */
export async function saveRootAtlasLocalEntry(rootRecord:ReferenceNote,input:RootAtlasLocalEntryInput):Promise<ReferenceNote>{
  const root=rootRecord.rootRecord;
  if(!root)throw new Error('A versioned Root Atlas record is required.');
  if(!rootRecord.material?.sourceIds.includes(`reference:${root.sourceReferenceId}`)){
    throw new Error('The Root Atlas record must retain its source-ground link.');
  }
  if(input.id===rootRecord.id||input.id===root.sourceReferenceId){
    throw new Error('A local register entry must have its own ID.');
  }
  if(input.status==='accepted'&&(!input.review?.reviewer.trim()||!Number.isFinite(Date.parse(input.review.reviewedAt)))){
    throw new Error('An accepted local mapping requires explicit review metadata.');
  }
  if(input.status!=='accepted'&&input.review!==undefined){
    throw new Error('Review metadata can be attached only to an explicitly accepted local mapping.');
  }
  const sourceIds=[`reference:${rootRecord.id}`] as [string,...string[]];
  const entry:ReferenceNote={
    id:input.id,
    title:input.name,
    content:input.interpretation,
    tags:['root-atlas-local-register'],
    sourceFilename:`local-register:${input.communityId}`,
    createdAt:input.createdAt,
    updatedAt:input.updatedAt,
    material:input.status==='accepted'
      ?{kind:'accepted',sourceIds,review:input.review!}
      :{kind:'interpretation',sourceIds},
    localRegister:{
      rootId:root.rootId,
      rootVersion:root.version,
      rootReferenceId:rootRecord.id,
      communityId:input.communityId,
      communityName:input.communityName,
      name:input.name,
      status:input.status,
      ...(input.review?{review:input.review}:{}),
      ...(input.syntheticFixture!==undefined?{syntheticFixture:input.syntheticFixture}:{}),
    },
  };
  await repository.saveReference(entry);
  return entry;
}

function rootSourceCitation(data:WorkspaceData, reference:ReferenceNote):string|undefined{
  const metadata=reference.rootRecord??reference.localRegister;
  if(!metadata)return undefined;
  const rootReferenceId=reference.rootRecord
    ?reference.rootRecord.sourceReferenceId
    :reference.localRegister?.rootReferenceId;
  const rootRecord=reference.rootRecord?reference:data.references.find(item=>item.id===rootReferenceId);
  const sourceReferenceId=rootRecord?.rootRecord?.sourceReferenceId;
  return sourceReferenceId
    ?data.references.find(item=>item.id===sourceReferenceId)?.sourceFilename
    :undefined;
}

function referenceWorkspaceMaterial(data:WorkspaceData,item:ReferenceNote):WorkspaceRecord{
  const root=item.rootRecord;
  const local=item.localRegister;
  const sourceRoot=data.references.find(candidate=>candidate.rootRecord?.sourceReferenceId===item.id);
  return {
    id:item.id,
    kind:'reference',
    title:item.title,
    materialKind:item.material?.kind??'unclassified',
    content:item.content,
    updatedAt:item.updatedAt,
    ...(root?{rootId:root.rootId,rootVersion:root.version,sourceCitation:rootSourceCitation(data,item)}:{}),
    ...(!root&&!local&&sourceRoot?.rootRecord?{
      rootId:sourceRoot.rootRecord.rootId,
      rootVersion:sourceRoot.rootRecord.version,
      sourceCitation:item.sourceFilename,
    }:{}),
    ...(local?{
      rootId:local.rootId,
      rootVersion:local.rootVersion,
      sourceCitation:rootSourceCitation(data,item),
      communityId:local.communityId,
      communityName:local.communityName,
      localRegisterName:local.name,
      localStatus:local.status,
    }:{}),
  };
}

function workspaceMaterials(data:WorkspaceData,communityId?:string):WorkspaceRecord[]{
  return [
    ...data.references
      .filter(item=>!item.localRegister||(communityId!==undefined&&item.localRegister.communityId===communityId))
      .map(item=>referenceWorkspaceMaterial(data,item)),
    ...data.books.map((item):WorkspaceRecord=>({id:item.id,kind:'book',title:item.title,materialKind:item.material?.kind??'unclassified',content:`${item.description} ${item.content}`,updatedAt:item.updatedAt})),
    ...data.socials.map((item):WorkspaceRecord=>({id:item.id,kind:'social',title:item.title,materialKind:item.material?.kind??'unclassified',content:item.content,updatedAt:item.updatedAt})),
  ];
}
function sourceIdsFor(data:WorkspaceData, material:WorkspaceMaterial):string[]{
  if(material.kind==='reference')return data.references.find(item=>item.id===material.id)?.material?.sourceIds??[];
  if(material.kind==='book'){
    const item=data.books.find(book=>book.id===material.id);
    return [...(item?.material?.sourceIds??[]),...(item?.sourceWorkId?[`headwaters-work:${item.sourceWorkId}`]:[])];
  }
  if(material.kind==='social'){
    const item=data.socials.find(draft=>draft.id===material.id);
    return [...(item?.material?.sourceIds??[]),...(item?.sourceId?[item.sourceId]:[])];
  }
  return [];
}
function resolveRelated(data:WorkspaceData, sourceId:string, relation:RelatedMaterial['relation']):RelatedMaterial{
  const separator=sourceId.indexOf(':');
  const prefix=separator<0?'':sourceId.slice(0,separator);
  const id=separator<0?sourceId:sourceId.slice(separator+1);
  const local=prefix==='reference'?data.references.find(item=>item.id===id)
    :prefix==='book'?data.books.find(item=>item.id===id)
    :prefix==='social'?data.socials.find(item=>item.id===id)
    :undefined;
  if(local){
    const kind:WorkspaceMaterialKind=prefix as WorkspaceMaterialKind;
    return {id:local.id,kind,title:local.title,materialKind:local.material?.kind??'unclassified',content:local.content,updatedAt:local.updatedAt,relation,targetId:sourceId};
  }
  if(prefix==='headwaters-work')return {id,kind:'headwaters-work',title:id,materialKind:'source',content:'',updatedAt:'',relation,targetId:sourceId};
  return {id:sourceId,kind:'unresolved',title:sourceId,materialKind:'unresolved',content:'',updatedAt:'',relation,targetId:sourceId};
}

/** Read one versioned root and its local entries; unscoped reads intentionally return source only. */
export function retrieveRootAtlasContext(
  data:WorkspaceData,
  rootId:string,
  rootVersion:string,
  communityId?:string,
):RootAtlasContext|null{
  const rootRecord=data.references.find(item=>item.rootRecord?.rootId===rootId&&item.rootRecord.version===rootVersion);
  if(!rootRecord?.rootRecord)return null;
  const sourceGround=data.references.find(item=>item.id===rootRecord.rootRecord?.sourceReferenceId);
  if(!sourceGround)return null;
  const localEntries=communityId===undefined?[]:data.references.filter(item=>
    item.localRegister?.rootId===rootId
    &&item.localRegister.rootVersion===rootVersion
    &&item.localRegister.rootReferenceId===rootRecord.id
    &&item.localRegister.communityId===communityId,
  );
  return {sourceGround,rootRecord,localEntries};
}

/** Search workspace records without writing. Local interpretations require an exact community scope. */
export function searchWorkspace(data:WorkspaceData, query:string, communityId?:string):WorkspaceRecord[]{
  const normalized=query.trim().toLocaleLowerCase();
  if(!normalized)return [];
  const matches=workspaceMaterials(data,communityId).filter(item=>`${item.title} ${item.content} ${item.kind} ${item.materialKind} ${item.rootId??''} ${item.communityName??''} ${item.localRegisterName??''}`.toLocaleLowerCase().includes(normalized));
  if(communityId===undefined)return matches;
  const linked:WorkspaceRecord[]=[];
  for(const match of matches){
    if(!match.communityId)continue;
    const local=data.references.find(item=>item.id===match.id)?.localRegister;
    if(!local)continue;
    const context=retrieveRootAtlasContext(data,local.rootId,local.rootVersion,communityId);
    if(!context)continue;
    for(const linkedReference of [context.sourceGround,context.rootRecord]){
      if(!linked.some(item=>item.id===linkedReference.id)){
        linked.push(referenceWorkspaceMaterial(data,linkedReference));
      }
    }
  }
  return [...linked,...matches].filter((item,index,array)=>array.findIndex(other=>other.kind===item.kind&&other.id===item.id)===index);
}

/** Return only explicit incoming and outgoing source links for one workspace record. */
export function relatedMaterials(data:WorkspaceData, kind:WorkspaceMaterialKind, id:string):RelatedMaterial[]{
  const current=workspaceMaterials(data).find(item=>item.kind===kind&&item.id===id);
  if(!current)return [];
  const related=sourceIdsFor(data,current).map(sourceId=>resolveRelated(data,sourceId,'source'));
  for(const candidate of workspaceMaterials(data)){
    if(candidate.kind===kind&&candidate.id===id)continue;
    if(sourceIdsFor(data,candidate).some(sourceId=>sourceId===`${kind}:${id}`)){
      related.push({...candidate,relation:'derivative',targetId:`${candidate.kind}:${candidate.id}`});
    }
  }
  return related.filter((item,index,array)=>array.findIndex(other=>other.targetId===item.targetId&&other.relation===item.relation)===index);
}

/** Return saved workspace records that explicitly cite one local record. */
export function materialsCiting(data:WorkspaceData, kind:WorkspaceMaterialKind, id:string):RelatedMaterial[]{
  return relatedMaterials(data,kind,id).filter(item=>item.relation==='derivative');
}

/** Trace every explicit source and derivative connection without writing to workspace data. */
export function materialLineage(
  data:WorkspaceData,
  kind:WorkspaceMaterialKind,
  id:string,
  externalSources:WorkspaceMaterial[]=[],
):MaterialLineageNode|null{
  const localMaterials=workspaceMaterials(data);
  const root=localMaterials.find(item=>item.kind===kind&&item.id===id);
  if(!root)return null;

  const keyFor=(material:WorkspaceMaterial)=>`${material.kind}:${material.id}`;
  const localByKey=new Map(localMaterials.map(material=>[keyFor(material),material]));
  const externalByKey=new Map(externalSources.map(material=>[keyFor(material),material]));
  const resolve=(targetId:string):{key:string;material:WorkspaceMaterial}=>{
    const separator=targetId.indexOf(':');
    const prefix=separator<0?'':targetId.slice(0,separator);
    const targetKey=`${prefix}:${separator<0?targetId:targetId.slice(separator+1)}`;
    const material=localByKey.get(targetKey)??externalByKey.get(targetKey);
    if(material)return {key:targetKey,material};
    const unresolvedKey=`unresolved:${targetId}`;
    return {key:unresolvedKey,material:{id:targetId,kind:'unresolved',title:targetId,materialKind:'unresolved',content:'',updatedAt:''}};
  };

  const sourcesByKey=new Map<string,Array<{key:string;material:WorkspaceMaterial}>>();
  const derivativesByKey=new Map<string,Array<{key:string;material:WorkspaceMaterial}>>();
  for(const candidate of localMaterials){
    const candidateKey=keyFor(candidate);
    const targets=new Set(sourceIdsFor(data,candidate));
    for(const targetId of targets){
      const target=resolve(targetId);
      const sources=sourcesByKey.get(candidateKey)??[];
      if(!sources.some(item=>item.key===target.key))sources.push(target);
      sourcesByKey.set(candidateKey,sources);
      const derivatives=derivativesByKey.get(target.key)??[];
      if(!derivatives.some(item=>item.key===candidateKey))derivatives.push({key:candidateKey,material:candidate});
      derivativesByKey.set(target.key,derivatives);
    }
  }

  const expanded=new Set<string>();
  const build=(material:WorkspaceMaterial,key:string,relation:MaterialLineageNode['relation'],ancestors:Set<string>):MaterialLineageNode=>{
    if(ancestors.has(key))return {key,material,relation,children:[],cycle:true};
    if(expanded.has(key))return {key,material,relation,children:[],repeated:true};
    expanded.add(key);
    const nextAncestors=new Set(ancestors);
    nextAncestors.add(key);
    const neighbors=[
      ...(sourcesByKey.get(key)??[]).map(item=>({...item,relation:'source' as const})),
      ...(derivativesByKey.get(key)??[]).map(item=>({...item,relation:'derivative' as const})),
    ];
    const unique=neighbors.filter((item,index)=>neighbors.findIndex(other=>other.key===item.key&&other.relation===item.relation)===index);
    return {
      key,
      material,
      relation,
      children:unique.map(item=>build(item.material,item.key,item.relation,nextAncestors)),
    };
  };
  return build(root,keyFor(root),'root',new Set());
}

export function makeId(){return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;}
export function timestamp(){return new Date().toISOString();}
export function wordCount(text:string){return text.trim()?text.trim().split(/\s+/).length:0;}
export function createBackup(data:WorkspaceData,songs:BackupSong[]=[],mixerDraft?:MixerDraft,kittEntries:KittEntry[]=data.kittEntries??[]){
  const backup={application:'Aquifer',formatVersion:BACKUP_VERSION,exportedAt:timestamp(),...data,songs,kittEntries,...(mixerDraft?{mixerDraft}:{})};
  if(new TextEncoder().encode(JSON.stringify(backup)).byteLength>IMPORT_LIMITS.backupBytes){
    throw new Error('Workspace backup exceeds the 75 MiB limit. Export fewer or smaller media files.');
  }
  return backup;
}
