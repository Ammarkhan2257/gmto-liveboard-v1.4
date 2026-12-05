import {useEffect,useRef,useState} from 'react';
import {api} from './onlineApi';
export const hintRetryDelay=(failures:number)=>Math.min(30000,2000*2**Math.min(4,Math.max(0,failures-1)));
export const fallbackPollMs=(connected:boolean)=>connected?5000:1800;
export function useBoardHints(lesson:number,onHint:()=>void,guest:boolean,actor:number){
 const cb=useRef(onHint);cb.current=onHint;
 const sender=useRef<()=>void>(()=>{});
 const [connected,setConnected]=useState(false);
 useEffect(()=>{
  let active=true,ready=false,failures=0,attempt=0;
  let socket:WebSocket|null=null,request:AbortController|null=null;
  let retry:ReturnType<typeof setTimeout>|undefined,timeout:ReturnType<typeof setTimeout>|undefined;
  const stop=()=>{attempt++;clearTimeout(timeout);clearTimeout(retry);request?.abort();request=null;const old=socket;socket=null;ready=false;if(old){old.onopen=old.onmessage=old.onerror=old.onclose=null;old.close();}if(active)setConnected(false);};
  function schedule(){if(!active||!navigator.onLine||retry!==undefined)return;retry=setTimeout(()=>{retry=undefined;void connect();},hintRetryDelay(++failures));}
  function failed(){stop();retry=undefined;schedule();}
  async function connect(){
   if(!active||!navigator.onLine||socket||request)return;
   const n=++attempt;request=new AbortController();timeout=setTimeout(()=>{if(active&&n===attempt)failed();},8000);
   try{
    const {ticket}=await api<{ticket:string}>(`/lessons/${lesson}/hint-ticket`,{}, {signal:request.signal});
    if(!active||n!==attempt)return;request=null;
    if(!/^[a-f0-9]{64}$/.test(ticket))throw Error('Invalid hint ticket');
    const wsUrl =
  location.hostname === 'board.portalgmto.online'
    ? 'wss://realtime.portalgmto.online/live'
    : `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/live`;

const ws = new WebSocket(wsUrl);
socket = ws;
    const current=()=>active&&n===attempt&&socket===ws;
    ws.onopen=()=>{if(current())try{ws.send(JSON.stringify({type:'admit',ticket}));}catch{failed();}};
    ws.onmessage=e=>{if(!current())return;try{const m=JSON.parse(e.data);if(m.type==='ready'&&!ready){clearTimeout(timeout);ready=true;failures=0;setConnected(true);cb.current();}else if(m.type==='changed'&&ready)cb.current();}catch{/* invalid hints have no authority */}};
    ws.onerror=()=>{if(current())failed();};ws.onclose=()=>{if(current())failed();};
   }catch{if(active&&n===attempt)failed();}
  }
  function resume(){if(!active||!navigator.onLine)return;if(!socket&&!request){clearTimeout(retry);retry=undefined;failures=0;void connect();}cb.current();}
  const offline=()=>{stop();retry=undefined;};const visible=()=>{if(document.visibilityState==='visible')resume();};
  sender.current=()=>{if(ready&&socket?.readyState===WebSocket.OPEN)try{socket.send(JSON.stringify({type:'changed'}));}catch{failed();}};
  setConnected(false);void connect();window.addEventListener('online',resume);window.addEventListener('offline',offline);document.addEventListener('visibilitychange',visible);
  return()=>{active=false;stop();sender.current=()=>{};window.removeEventListener('online',resume);window.removeEventListener('offline',offline);document.removeEventListener('visibilitychange',visible);};
 },[lesson,guest,actor]);
 return {connected,state:connected?'WebSocket connected':guest?'Guest sync (polling)':'Polling fallback',hint:()=>sender.current()};
}
