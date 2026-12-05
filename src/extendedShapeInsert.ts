import {CaptureUpdateAction,convertToExcalidrawElements} from '@excalidraw/excalidraw';
import type {BoardAPI} from './TeachingTools';
import type {Preset} from './toolPresets';
import {shapePoints,safeShapeStyle} from './shapeCatalog';
import type {Point} from './shapeCatalog';
type Skeleton=NonNullable<Parameters<typeof convertToExcalidrawElements>[0]>[number];
// Closed native line element, not a new engine element type. Editable vertices; fill rendering requires integration verification.
export function insertExtendedShape(api:BoardAPI,id:string,a:Point,b:Point,p:Preset){
 const state=api.getAppState();if(state.isLoading||state.viewModeEnabled||state.editingTextElement||state.newElement)throw Error('Finish current edit first');
 const existing=api.getSceneElementsIncludingDeleted();if(existing.length>=10000)throw Error('Page object limit reached');
 const x=Math.min(a[0],b[0]),y=Math.min(a[1],b[1]),w=Math.abs(b[0]-a[0]),h=Math.abs(b[1]-a[1]);safeShapeStyle(p);
 const pts=shapePoints(id,x,y,w,h),[ox,oy]=pts[0];
 const skeleton={type:'line',x:ox,y:oy,points:pts.map(([px,py])=>[px-ox,py-oy]),width:w,height:h,strokeColor:p.colour,backgroundColor:p.fill,fillStyle:'solid',strokeWidth:p.width,strokeStyle:p.style,opacity:p.opacity,roughness:0,roundness:null} as unknown as Skeleton;
 const added=convertToExcalidrawElements([skeleton]);if(added.length!==1)throw Error('Shape creation failed');
 api.updateScene({elements:[...existing,...added.map(e=>({...e,index:null}))],appState:{selectedElementIds:{[added[0].id]:true},selectedGroupIds:{}},captureUpdate:CaptureUpdateAction.IMMEDIATELY});
}
