import {useEffect,useState} from 'react';
import type {BoardAPI} from './TeachingTools';
import type {Participant} from './boardPresence';
import {participantColour} from './boardPresence';
/** Sampled presence pointers, not a live drawing stream. Never intercept canvas input. */
export function RemotePointers({api,peers}:{api:BoardAPI|null;peers:Participant[]}){
 const [view,setView]=useState<{x:number;y:number;z:number;w:number;h:number}|null>(null);
 useEffect(()=>{if(!api){setView(null);return;}function read(){if(!api)return;const a=api.getAppState();const next={x:a.scrollX,y:a.scrollY,z:a.zoom.value,w:a.width,h:a.height};setView(old=>old&&Object.keys(next).every(k=>old[k as keyof typeof next]===next[k as keyof typeof next])?old:next)}read();const t=setInterval(read,180);return()=>clearInterval(t)},[api]);
 if(!view)return null;return <div className="gm298-pointers" aria-hidden="true">{peers.map(p=>{const c=p.view?.cursor;if(!c)return null;const x=(c.x+view.x)*view.z,y=(c.y+view.y)*view.z;if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>view.w||y>view.h)return null;const colour=participantColour(p.id);return <div key={p.id} className={"gm298-pointer"+(x>view.w-150?" gm299-flip":"")+(y>view.h-24?" gm299-up":"")} style={{left:x,top:y,color:colour}}><svg width="15" height="20" viewBox="0 0 15 20"><path d="M1 1L1 17L5 12L10 19L13 17L8 10L14 9Z" fill="currentColor" stroke="white" strokeWidth="1"/></svg><span style={{background:colour}}>{p.name}</span></div>})}</div>
}
