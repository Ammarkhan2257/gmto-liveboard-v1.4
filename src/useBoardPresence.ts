import {useEffect,useRef,useState} from 'react';
import {api,ApiError} from './onlineApi';
import {parsePresence,presenceChanges} from './boardPresence';
import type {Participant,PresenceNotice,PresenceView} from './boardPresence';
import {presenceDelay,presenceKey} from './classroomPerformanceV2932';
export function useBoardPresence(lesson:number,user:number,readView:()=>PresenceView|undefined){
 const [participants,setParticipants]=useState<Participant[]>([]),[available,setAvailable]=useState(false),[notices,setNotices]=useState<PresenceNotice[]>([]);
 const seq=useRef(0), read=useRef(readView);read.current=readView;
 useEffect(()=>{
  let active=true,running=false,denied=false,wake=false,previous:Participant[]|null=null,key='',timeout:ReturnType<typeof setTimeout>|undefined,request:AbortController|null=null;
  const dismissals=new Set<ReturnType<typeof setTimeout>>();
  setParticipants([]);setAvailable(false);setNotices([]);
  function clear(){clearTimeout(timeout);timeout=undefined;}
  function unavailable(){previous=null;if(key!==''){key='';setParticipants([]);}setAvailable(false);for(const t of dismissals)clearTimeout(t);dismissals.clear();setNotices(old=>old.length?[]:old);}
  function schedule(delay:number){clear();if(active&&navigator.onLine)timeout=setTimeout(()=>void tick(),delay);}
  async function tick(){
   if(!active||running||!navigator.onLine)return;clear();running=true;wake=false;const controller=new AbortController();request=controller;const deadline=setTimeout(()=>controller.abort(),10000);
   try{
    const raw=await api<unknown>(`/lessons/${lesson}/presence`,{view:read.current()??null},{signal:controller.signal});if(!active)return;if(controller.signal.aborted||!navigator.onLine)throw Error("Presence request interrupted.");
    const next=parsePresence(raw);if(!next.some(p=>p.id===user))throw Error('Presence not admitted');
    const updates=presenceChanges(previous,next,user,++seq.current).slice(-3);previous=next;denied=false;setAvailable(true);
    const nextKey=presenceKey(next);if(key!==nextKey){key=nextKey;setParticipants(next);}
    if(updates.length){setNotices(old=>[...old,...updates].slice(-3));for(const n of updates){const t=setTimeout(()=>{dismissals.delete(t);if(active)setNotices(old=>old.filter(x=>x.id!==n.id));},4000);dismissals.add(t);}}
   }catch(e){if(active){unavailable();denied=e instanceof ApiError&&[401,403,404,405].includes(e.status);}}
   finally{clearTimeout(deadline);request=null;running=false;if(active&&navigator.onLine)schedule(wake&&!denied?0:presenceDelay(document.visibilityState==='hidden',denied));}
  }
  function resume(){if(!active||!navigator.onLine)return;clear();if(running){wake=true;return;}if(denied){schedule(presenceDelay(false,true));return;}void tick();}
  function offline(){clear();wake=false;request?.abort();unavailable();}
  function visibility(){if(document.visibilityState==='visible')resume();}
  window.addEventListener('online',resume);window.addEventListener('offline',offline);document.addEventListener('visibilitychange',visibility);
  void tick();return()=>{active=false;clear();request?.abort();for(const t of dismissals)clearTimeout(t);window.removeEventListener('online',resume);window.removeEventListener('offline',offline);document.removeEventListener('visibilitychange',visibility);};
 },[lesson,user]);
 return {participants,available,notices,dismiss:(id:string)=>setNotices(old=>old.filter(x=>x.id!==id))};
}
