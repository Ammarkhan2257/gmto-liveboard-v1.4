import {useEffect,useRef,useState} from 'react';
import {viewportCoordsToSceneCoords} from '@excalidraw/excalidraw';
import type {BoardAPI} from './TeachingTools';
import type {Preset} from './toolPresets';
import {dragBounds,shapePoints,shapeById} from './shapeCatalog';
import type {Point} from './shapeCatalog';
import {insertExtendedShape} from './extendedShapeInsert';
type Drag={id:number;target:HTMLCanvasElement;start:Point;end:Point;square:boolean};
export function useExtendedShape(api:BoardAPI|null,scope:string,canEdit:boolean,continuous:boolean,style:Preset,onMessage:(s:string)=>void){
 const signal=(down:boolean)=>window.dispatchEvent(new CustomEvent('gmto:extended-drag',{detail:down}));
 const [armed,setArmed]=useState<string|null>(null),[drag,setDrag]=useState<Drag|null>(null);const current=useRef<Drag|null>(null),latest=useRef({style,continuous,onMessage,canEdit});latest.current={style,continuous,onMessage,canEdit};
 function cancel(){const d=current.current;current.current=null;if(d)signal(false);if(d&&d.target.hasPointerCapture(d.id))try{d.target.releasePointerCapture(d.id)}catch{/* capture gone */}setDrag(null);setArmed(null);}
 useEffect(()=>{cancel()},[scope,api]);
 useEffect(()=>{if(!canEdit)cancel()},[canEdit]);
 useEffect(()=>{if(!armed||!api||!canEdit)return;const shape=armed,editor=api;
  const consume=(e:PointerEvent)=>{e.preventDefault();e.stopImmediatePropagation()};
  const down=(e:PointerEvent)=>{if(current.current||!latest.current.canEdit||e.button!==0||!e.isPrimary||!(e.target instanceof HTMLCanvasElement)||!e.target.closest('.wb-shell .excalidraw'))return;const a=editor.getAppState();if(a.viewModeEnabled||a.isLoading||a.editingTextElement||a.newElement)return;if(a.activeTool.type!=='selection'){cancel();return;}consume(e);const d:Drag={id:e.pointerId,target:e.target,start:[e.clientX,e.clientY],end:[e.clientX,e.clientY],square:e.shiftKey};current.current=d;signal(true);setDrag(d);try{e.target.setPointerCapture(e.pointerId)}catch{cancel()}};
  const move=(e:PointerEvent)=>{const d=current.current;if(!d||d.id!==e.pointerId)return;consume(e);const next={...d,end:[e.clientX,e.clientY] as Point,square:e.shiftKey};current.current=next;setDrag(next)};
  const up=(e:PointerEvent)=>{const d=current.current;if(!d||d.id!==e.pointerId)return;consume(e);current.current=null;signal(false);setDrag(null);try{if(d.target.hasPointerCapture(d.id))d.target.releasePointerCapture(d.id);if(!latest.current.canEdit)return;const b=dragBounds(d.start,[e.clientX,e.clientY],e.shiftKey);if(b.w<5||b.h<5)return;const a=editor.getAppState();const p=viewportCoordsToSceneCoords({clientX:b.x,clientY:b.y},a),q=viewportCoordsToSceneCoords({clientX:b.x+b.w,clientY:b.y+b.h},a);insertExtendedShape(editor,shape,[p.x,p.y],[q.x,q.y],latest.current.style);latest.current.onMessage('Shape inserted.');}catch(err){latest.current.onMessage(err instanceof Error?err.message:String(err));}finally{if(!latest.current.continuous)setArmed(null)}};
  const interrupt=()=>cancel();const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cancel()}};const lost=(e:PointerEvent)=>{if(current.current?.id===e.pointerId)cancel()};
  window.addEventListener('pointerdown',down,true);window.addEventListener('pointermove',move,true);window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',lost,true);window.addEventListener('lostpointercapture',lost,true);window.addEventListener('blur',interrupt);window.addEventListener('keydown',key,true);
  return()=>{window.removeEventListener('pointerdown',down,true);window.removeEventListener('pointermove',move,true);window.removeEventListener('pointerup',up,true);window.removeEventListener('pointercancel',lost,true);window.removeEventListener('lostpointercapture',lost,true);window.removeEventListener('blur',interrupt);window.removeEventListener('keydown',key,true);const d=current.current;current.current=null;if(d)signal(false);if(d&&d.target.hasPointerCapture(d.id))try{d.target.releasePointerCapture(d.id)}catch{/* no capture */}};
 },[armed,api,canEdit,scope]);
 const arm=(id:string)=>{if(!api||!canEdit||!shapeById(id))return false;const a=api.getAppState();if(a.viewModeEnabled||a.isLoading||a.editingTextElement||a.newElement)return false;cancel();api.setActiveTool({type:'selection'});setArmed(id);return true};
 let points='';if(drag&&armed){const b=dragBounds(drag.start,drag.end,drag.square);if(b.w>=2&&b.h>=2)points=shapePoints(armed,b.x,b.y,b.w,b.h).map(p=>p.join(',')).join(' ')}
 return {armed,arm,cancel,preview:armed&&points?<svg className="gm26-drag-preview" aria-hidden="true"><polygon points={points} stroke={style.colour} strokeWidth={Math.max(1,style.width)} strokeDasharray={style.style==='dashed'?'9 5':style.style==='dotted'?'2 5':undefined} fill={style.fill==='transparent'?'none':style.fill} opacity={style.opacity/100}/></svg>:null};
}
