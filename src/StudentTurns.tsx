import {useEffect,useRef,useState} from 'react';
import {api} from './onlineApi';
import './gmto-turns-v2917.css';
type Turn={id:number;name:string;token:string|null;kind:'hand'|'edit'|null;state:string;remaining:number;base_role:'reader'|'reviewer'|'editor'};
const message=(e:unknown)=>e instanceof Error?e.message:String(e);
function useTurnRequest<T>(path:string,enabled:boolean){
 const [data,setData]=useState<T|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const active=useRef(false),reading=useRef(false),writing=useRef(false),epoch=useRef(0),sequence=useRef(0);
 useEffect(()=>{const n=++epoch.current;active.current=enabled;setData(null);setError('');setBusy(false);reading.current=false;writing.current=false;if(!enabled)return;
  async function tick(){if(reading.current||writing.current||!active.current||n!==epoch.current)return;reading.current=true;const seq=sequence.current;try{const r=await api<T>(path);if(n===epoch.current&&seq===sequence.current){setData(r);setError('');}}catch(e){if(n===epoch.current&&seq===sequence.current)setError(message(e));}finally{if(n===epoch.current)reading.current=false;}}
  void tick();const timer=setInterval(()=>void tick(),6000);return()=>{active.current=false;epoch.current++;clearInterval(timer);};
 },[path,enabled]);
 async function send(body:unknown){if(!active.current||writing.current)return;const n=epoch.current;sequence.current++;writing.current=true;setBusy(true);try{await api(path,body);const r=await api<T>(path);if(n===epoch.current){setData(r);setError('');}}catch(e){if(n===epoch.current)setError(message(e));}finally{if(n===epoch.current){writing.current=false;setBusy(false);}}}
 return {data,error,busy,send};
}
export function GuestStudentTurns({lesson,enabled,online,blocked,closed,following,role,explore,dirty}:{lesson:number;enabled:boolean;online:boolean;blocked:boolean;closed:boolean;following:boolean;role:string;explore:()=>void;dirty:boolean}){
 const {data:t,error,busy,send}=useTurnRequest<Turn>(`/guest/lessons/${lesson}/student-turn`,enabled&&online&&!closed&&!blocked);
 if(!enabled||closed||blocked||!online)return null;
 if(error)return <div className="gm2917-guest-turn" role="status">Classroom requests unavailable. Retrying…</div>;
 if(!t)return null;
 const pending=t.state==='pending',approved=t.state==='approved';
 return <div className="gm2917-guest-turn" aria-label="Student classroom requests"><span role="status" aria-live="polite">{approved?(role==='reviewer'?`Your turn · about ${Math.ceil(t.remaining/60)} min left${dirty?' · save answers now':''}`:'Your turn approved · syncing permissions'):pending?(t.kind==='hand'?'Hand raised':'Writing requested'):t.state==='acknowledged'?'Tutor acknowledged':t.state==='declined'?'Request declined':t.state==='expired'||t.state==='ended'?'Request or turn ended':'Classroom'}</span>{approved?<>{following&&<button type="button" onClick={explore}>Explore to write</button>}</>:pending?<button type="button" disabled={busy} onClick={()=>void send({action:'cancel',token:t.token})}>Cancel</button>:<><button type="button" disabled={busy} onClick={()=>void send({action:'hand'})}>Raise hand</button>{t.base_role==='reader'&&<button type="button" disabled={busy} onClick={()=>void send({action:'edit'})}>Request writing</button>}</>}</div>;
}
export function TutorStudentTurns({lesson,enabled}:{lesson:number;enabled:boolean}){
 const {data,error,busy,send}=useTurnRequest<{requests:Turn[]}>(`/lessons/${lesson}/student-turns`,enabled);
 const [expanded,setExpanded]=useState(true);const requests=data?.requests??[];const count=requests.length;
 useEffect(()=>{if(count)setExpanded(true)},[count]);
 if(!enabled||!count)return null;
 return <aside className="gm2917-tutor-turn" aria-label="Student requests"><button type="button" className="gm2917-turn-heading" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>Student requests ({count}) <span>{expanded?'−':'+'}</span></button>{expanded&&<div className="gm2917-turn-list" aria-live="polite">{requests.map(t=><div key={t.token??t.id} className="gm2917-turn-row"><strong>{t.name}</strong><small>{t.state==='approved'?`Writing enabled · about ${Math.ceil(t.remaining/60)} min`:t.kind==='hand'?'Raised hand':'Requests writing access'}</small><div>{t.state==='approved'?<button disabled={busy||!!error} onClick={()=>void send({id:t.id,token:t.token,action:'end'})}>End turn</button>:<><button className="gm2917-turn-primary" disabled={busy||!!error} onClick={()=>void send({id:t.id,token:t.token,action:t.kind==='hand'?'acknowledge':'approve'})}>{t.kind==='hand'?'Acknowledge':'Allow 5 min'}</button><button disabled={busy||!!error} onClick={()=>void send({id:t.id,token:t.token,action:'decline'})}>Decline</button></>}</div></div>)}{error&&<p role="alert">{error}</p>}</div>}</aside>;
}
