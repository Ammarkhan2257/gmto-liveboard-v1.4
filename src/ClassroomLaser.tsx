import {useEffect,useRef,useState} from 'react';
import {viewportCoordsToSceneCoords} from '@excalidraw/excalidraw';
import type {BoardAPI} from './TeachingTools';
import {screenPoint,validLaser} from './laserState';
import type {LaserPoint} from './laserState';
export function ClassroomLaser({api,enabled,following,scope,onStop,onPoint,remote}:{api:BoardAPI|null;enabled:boolean;following:boolean;scope:string;onStop:()=>void;onPoint?:(p:LaserPoint|null)=>void;remote?:()=>LaserPoint|null}){
 const [dot,setDot]=useState<LaserPoint|null>(null),latest=useRef({onStop,onPoint,remote});latest.current={onStop,onPoint,remote};
 useEffect(()=>{setDot(null);if(!api||!enabled)return;const editor=api;let frame=0;let last:LaserPoint|null=null;const clear=()=>{last=null;latest.current.onPoint?.(null);setDot(null)};const target=(e:PointerEvent)=>e.target instanceof HTMLCanvasElement&&!!e.target.closest('.wb-shell .excalidraw');
 const move=(e:PointerEvent)=>{if(!target(e)){clear();return;}const a=editor.getAppState();if(a.isLoading||a.editingTextElement||a.newElement){clear();latest.current.onStop();return;}const p=viewportCoordsToSceneCoords({clientX:e.clientX,clientY:e.clientY},a);if(!validLaser(p))return;last=p;latest.current.onPoint?.(p);if(!frame)frame=requestAnimationFrame(()=>{frame=0;setDot(last?screenPoint(last,editor.getAppState()):null)});};
 const consume=(e:PointerEvent)=>{if(!target(e)||e.button!==0)return;e.preventDefault();e.stopImmediatePropagation();};const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){clear();latest.current.onStop();}};const blur=()=>clear();
 window.addEventListener('pointermove',move,true);window.addEventListener('pointerdown',consume,true);window.addEventListener('pointerup',consume,true);window.addEventListener('keydown',key,true);window.addEventListener('blur',blur);return()=>{if(frame)cancelAnimationFrame(frame);window.removeEventListener('pointermove',move,true);window.removeEventListener('pointerdown',consume,true);window.removeEventListener('pointerup',consume,true);window.removeEventListener('keydown',key,true);window.removeEventListener('blur',blur);latest.current.onPoint?.(null);};},[api,enabled,scope]);
 useEffect(()=>{if(!api||!following||enabled)return;const editor=api;const read=()=>{const p=latest.current.remote?.();const a=editor.getAppState();if(!p||a.isLoading){setDot(null);return;}const q=screenPoint(p,a);setDot(q.x>=a.offsetLeft&&q.y>=a.offsetTop&&q.x<=a.offsetLeft+a.width&&q.y<=a.offsetTop+a.height?q:null)};read();const t=setInterval(read,100);return()=>{clearInterval(t);setDot(null)}},[api,following,enabled,scope]);
 return dot&&(enabled||following)?<span className="gm284-laser" style={{left:dot.x,top:dot.y}} aria-hidden="true"/>:null;
}
