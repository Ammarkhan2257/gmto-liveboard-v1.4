import {CaptureUpdateAction,convertToExcalidrawElements,getCommonBounds,viewportCoordsToSceneCoords} from '@excalidraw/excalidraw';
import type {BoardAPI} from './TeachingTools';
import type {Primitive} from './teaching';
type Skeleton=NonNullable<Parameters<typeof convertToExcalidrawElements>[0]>[number];
function skeleton(p:Primitive):Skeleton {
 const common={strokeColor:p.color,roughness:0,opacity:100};
 if(p.kind==='text')return {...common,type:'text',x:p.x,y:p.y,text:p.text,fontSize:p.size,fontFamily:2};
 if(p.kind==='rectangle'||p.kind==='ellipse')return {...common,type:p.kind,x:p.x,y:p.y,width:p.w,height:p.h,backgroundColor:p.fill,fillStyle:'solid',strokeWidth:2,roundness:null};
 if(!('points' in p))throw new Error('Unknown drawing primitive');
 const [x,y]=p.points[0];const points=p.points.map(([a,b])=>[a-x,b-y]);
 const xs=points.map(v=>v[0]),ys=points.map(v=>v[1]);
 // LocalPoint is branded in 0.18.1; these are verified numeric pairs.
 return {...common,type:p.kind,x,y,width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys),points,strokeWidth:p.width,roundness:null} as unknown as Skeleton;
}
export function insertGeometry(api:BoardAPI,parts:Primitive[]){
  const state=api.getAppState();if(state.isLoading||state.viewModeEnabled||state.editingTextElement||state.newElement)throw new Error('Finish the current drawing or text edit first.');
  const existing=api.getSceneElementsIncludingDeleted();const visible=api.getSceneElements();if(existing.length+parts.length>10000)throw new Error('This page is too large; add another page.');
  const raw=convertToExcalidrawElements(parts.map(skeleton));if(!raw.length)throw new Error('Nothing to insert.');
  const [minX,minY,maxX,maxY]=getCommonBounds(raw);const center=viewportCoordsToSceneCoords({clientX:state.offsetLeft+state.width/2,clientY:state.offsetTop+state.height/2},state);
  // Append to the right of all existing objects, keeping originals and their history.
  const bounds=visible.length?getCommonBounds(visible):null;
  const dx=bounds?bounds[2]+100-minX:center.x-(minX+maxX)/2;
  const dy=bounds?bounds[1]-minY:center.y-(minY+maxY)/2;
  const group=crypto.randomUUID();const added=raw.map(el=>({...el,x:el.x+dx,y:el.y+dy,index:null,groupIds:raw.length>1?[group]:[]}));
  api.updateScene({elements:[...existing,...added],appState:{selectedElementIds:Object.fromEntries(added.map(el=>[el.id,true])),selectedGroupIds:raw.length>1?{[group]:true}:{}},captureUpdate:CaptureUpdateAction.IMMEDIATELY});
  api.setActiveTool({type:'selection'});api.scrollToContent(added,{fitToContent:true});return added.length;
}
