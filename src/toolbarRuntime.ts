import {isPresetTool,type PresetTool,type Preset,validColour,widths} from './toolPresets';
export type ToolName=PresetTool|'hand'|'selection'|'eraser'|'image'|'frame';
export function engineTool(id:ToolName){return id==='highlighter'?'freedraw':id;}
export function lockedTool(id:ToolName,continuous:boolean){return continuous&&isPresetTool(id);}
export function resolveActive(actual:string,logical:ToolName,stroke?:string,opacity?:number,marker?:Preset):ToolName{
 if(actual==='freedraw'&&logical==='highlighter'&&marker&&stroke?.toLowerCase()===marker.colour.toLowerCase()&&opacity===marker.opacity)return 'highlighter';
 return (isPresetTool(actual)&&actual!=='highlighter')||['hand','selection','eraser','image','frame'].includes(actual)?actual as ToolName:'selection';
}
// Ignore a transient stale engine observation during the same requested transition. Never ignore it indefinitely.
export type Transition={target:ToolName;until:number};
export function observe(actual:string,logical:ToolName,pending:Transition|null,now:number,stroke?:string,opacity?:number,marker?:Preset){
 if(pending&&now<pending.until){
  const expected=engineTool(pending.target);
  const markerReady=pending.target!=='highlighter'||(marker&&stroke?.toLowerCase()===marker.colour.toLowerCase()&&opacity===marker.opacity);
  if(actual!==expected||!markerReady)return {choice:logical,pending};
 }
 return {choice:resolveActive(actual,logical,stroke,opacity,marker),pending:null};
}
export function colourList(raw:unknown,max=50):string[]{return Array.isArray(raw)?[...new Set(raw.filter(validColour).map(c=>c.toLowerCase()))].slice(0,max):[];}
export function boardColours(elements:readonly {strokeColor?:unknown;backgroundColor?:unknown;isDeleted?:boolean}[]):string[]{const out=new Set<string>();for(let i=elements.length-1;i>=0&&out.size<25;i--){const e=elements[i];if(!e.isDeleted)for(const c of [e.strokeColor,e.backgroundColor])if(validColour(c))out.add(c.toLowerCase());}return [...out].slice(0,25);}
export function slotWidths(raw:unknown,fallback:number){return Array.from({length:5},(_,i)=>Array.isArray(raw)&&widths.includes(raw[i])?Number(raw[i]):fallback);}
export function slotWidth(list:number[],slot:number,width:number){return Number.isInteger(slot)&&slot>=0&&slot<5&&widths.includes(width)?list.map((v,i)=>i===slot?width:v):[...list];}
export function selectedSlot(colours:string[],sizes:number[],v:Pick<Preset,'colour'|'width'>){return colours.findIndex((c,i)=>c.toLowerCase()===v.colour.toLowerCase()&&sizes[i]===v.width);}
