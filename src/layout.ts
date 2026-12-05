export type Rect = {x:number;y:number;width:number;height:number};
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(n,Math.max(min,max)));
export type PanelState={pinned:boolean;minimized:boolean;expanded:boolean;position?:{x:number;y:number};size?:{width:number;height:number}};
export function libraryBounds(canvas:Rect,anchor:Rect,state:PanelState):Rect {
  const margin=8, maxWidth=Math.max(0,canvas.width-margin*2), maxHeight=Math.max(0,canvas.height-margin*2);
  const height=state.minimized?Math.min(40,maxHeight):state.expanded?maxHeight:Math.min(maxHeight,Math.max(0,canvas.height*(state.size?.height?0.60:0.45)),Math.max(0,state.size?.height??360));
  const width=state.expanded?maxWidth:Math.min(maxWidth,Math.max(320,state.size?.width??850));
  const x=clamp(state.expanded?canvas.x+margin:state.position?.x??anchor.x,canvas.x+margin,canvas.x+canvas.width-margin-width);
  const y=clamp(state.expanded?canvas.y+margin:state.position?.y??anchor.y+anchor.height+4,canvas.y+margin,canvas.y+canvas.height-margin-height);
  return {x,y,width,height};
}
export function afterInsert(state:PanelState,success:boolean):'keep'|'close'{return success&&!state.pinned?'close':'keep';}
export type ToolbarPlacement=Rect&{side:'above'|'below'|'left'|'right'|'dock'};
const overlap=(a:Rect,b:Rect)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
const inside=(a:Rect,b:Rect)=>a.x>=b.x&&a.y>=b.y&&a.x+a.width<=b.x+b.width&&a.y+a.height<=b.y+b.height;
// `dock` must be a reserved strip outside the drawing viewport, not an overlay.
export function toolbarBounds(canvas:Rect,selection:Rect,dock:Rect,size:{width:number;height:number},pinned=false):ToolbarPlacement {
  const gap=8;
  const width=Math.min(size.width,canvas.width),height=size.height;
  const x=clamp(selection.x+(selection.width-width)/2,canvas.x,canvas.x+canvas.width-width);
  const y=clamp(selection.y+(selection.height-height)/2,canvas.y,canvas.y+canvas.height-height);
  const candidates:ToolbarPlacement[]=[{x,y:selection.y-height-gap,width,height,side:'above'},{x,y:selection.y+selection.height+gap,width,height,side:'below'},{x:selection.x-width-gap,y,width,height,side:'left'},{x:selection.x+selection.width+gap,y,width,height,side:'right'}];
  if(!pinned){const fit=candidates.find(r=>inside(r,canvas)&&!overlap(r,selection));if(fit)return fit;}
  return {x:dock.x,y:dock.y,width:Math.min(size.width,dock.width),height:Math.min(size.height,dock.height),side:'dock'};
}
