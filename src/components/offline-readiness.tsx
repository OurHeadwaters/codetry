import { useEffect, useState } from 'react';
import { HardDrive, WifiOff } from 'lucide-react';

type OfflineAppState='checking'|'ready'|'preview'|'unsupported'|'error';
type PersistenceState='checking'|'granted'|'not-granted'|'unavailable';

export default function OfflineReadiness(){
  const [offlineState,setOfflineState]=useState<OfflineAppState>('checking');
  const [persistenceState,setPersistenceState]=useState<PersistenceState>('checking');
  const [requesting,setRequesting]=useState(false);
  const [message,setMessage]=useState('');

  useEffect(()=>{
    let active=true;
    if(!('serviceWorker' in navigator)){
      setOfflineState('unsupported');
    }else if(!import.meta.env.PROD){
      setOfflineState('preview');
    }else{
      void navigator.serviceWorker.ready.then(registration=>{
        if(active)setOfflineState(registration.active?'ready':'error');
      }).catch(()=>{
        if(active)setOfflineState('error');
      });
    }
    const storage=navigator.storage;
    if(!storage?.persisted){
      setPersistenceState('unavailable');
    }else{
      void storage.persisted().then(granted=>{
        if(active)setPersistenceState(granted?'granted':'not-granted');
      }).catch(()=>{
        if(active)setPersistenceState('unavailable');
      });
    }
    return()=>{active=false;};
  },[]);

  const requestPersistence=async()=>{
    if(!navigator.storage?.persist){setPersistenceState('unavailable');return;}
    setRequesting(true);
    setMessage('');
    try{
      const granted=await navigator.storage.persist();
      setPersistenceState(granted?'granted':'not-granted');
      setMessage(granted
        ?'The browser marked this workspace as persistent storage.'
        :'The browser did not grant persistent storage. Keep a separate backup.');
    }catch{
      setPersistenceState('unavailable');
      setMessage('This browser could not request persistent storage. Keep a separate backup.');
    }finally{setRequesting(false);}
  };

  const offlineMessage=offlineState==='ready'
    ?'Offline app files are cached on this device. Open this site once after updates to refresh them.'
    :offlineState==='preview'
      ?'The development preview needs internet. A production build will cache its files for offline launch.'
      :offlineState==='unsupported'
        ?'This browser does not support offline app caching.'
        :offlineState==='error'
          ?'Could not confirm the offline cache. Open the site online once and try again.'
          :'Checking the offline app cache…';

  return <section className="panel settings-card offline-readiness" data-testid="panel-offline-readiness">
    <div className="offline-readiness-heading"><WifiOff size={18}/><h2>Use {(import.meta.env as {VITE_PUBLIC_MIXER_MODE?:string}).VITE_PUBLIC_MIXER_MODE==='1'?'CODETRY':'Aquifer'} offline</h2></div>
    <p className="content-help" role="status" data-testid="status-offline-app">{offlineMessage}</p>
    <p className="content-help">Your library and media stay in this browser. A backup on a separate device or drive is still needed if this device is lost, reset, or its site data is cleared.</p>
    <div className="offline-storage-row">
      <span className="row-meta" data-testid="status-persistent-storage">
        {persistenceState==='granted'?'Browser storage is marked persistent.':persistenceState==='not-granted'?'Browser storage persistence is not granted.':persistenceState==='unavailable'?'This browser cannot report persistent storage.':'Checking storage protection…'}
      </span>
      {persistenceState!=='granted'&&persistenceState!=='unavailable'&&<button type="button" className="button button-soft button-small" onClick={()=>void requestPersistence()} disabled={requesting} data-testid="button-request-persistent-storage"><HardDrive size={14}/>{requesting?'Requesting…':'Protect local storage'}</button>}
    </div>
    {message&&<p className="content-help" role="status" data-testid="status-storage-request">{message}</p>}
    <p className="content-help">Storage protection is best-effort; it cannot prevent a manual clear or device failure.</p>
  </section>;
}
