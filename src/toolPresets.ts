// Browser-local preferences, never serialized into lesson scene or network requests.
export const tools = ['freedraw','highlighter','line','arrow','rectangle','diamond','ellipse','text'] as const;
export type PresetTool=typeof tools[number];
export type Style='solid'|'dashed'|'dotted';
export type Preset={colour:string;fill:string;width:number;opacity:number;style:Style;start:boolean;end:boolean;font:number;size:number;align:'left'|'center'|'right'};
export type Presets=Record<PresetTool,Preset>;
export const palette=['#ffffff','#fff38a','#facc15','#fbbf73','#f59e0b','#e5e7eb','#fbcfe8','#fca5a5','#ef4444','#991b1b','#cbd5e1','#d9f99d','#86efac','#16a34a','#065f46','#64748b','#bae6fd','#38bdf8','#2563eb','#1e40af','#111827','#c4b5fd','#a855f7','#6366f1','#172554'];
export const quickPen=['#111827','#2563eb','#f59e0b','#ffffff','#ef4444'];
export const quickMarker=['#facc15','#c4b5fd','#86efac','#fdba74','#fca5a5'];
export const storageKey='gmto.liveboard.tool-presets.v19';
export const widths=[1,2,3,4,6,8,10,12];
export const opacities=[20,25,35,50,75,100];
export const sizes=[12,16,20,24,28,32,40,48,64];
export const isPresetTool=(s:string):s is PresetTool=>(tools as readonly string[]).includes(s);
export function defaults():Presets {const base:Preset={colour:'#2563eb',fill:'transparent',width:2,opacity:100,style:'solid',start:false,end:true,font:2,size:20,align:'left'};return Object.fromEntries(tools.map(t=>[t,{...base,...(t==='highlighter'?{colour:'#facc15',width:8,opacity:35}:t==='text'?{colour:'#111827'}:{})}])) as Presets;}
export function validColour(v:unknown):v is string{return typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)}
export function normalize(raw:unknown):Presets {const out=defaults();if(!raw||typeof raw!=='object')return out;for(const t of tools){const x=(raw as Record<string,unknown>)[t];if(!x||typeof x!=='object')continue;const a=x as Partial<Preset>;const b=out[t];if(validColour(a.colour))b.colour=a.colour;if(validFill(a.fill))b.fill=a.fill;if(widths.includes(a.width??0))b.width=a.width!;if(opacities.includes(a.opacity??0))b.opacity=a.opacity!;if(a.style==='solid'||a.style==='dashed'||a.style==='dotted')b.style=a.style;if(typeof a.start==='boolean')b.start=a.start;if(typeof a.end==='boolean')b.end=a.end;if([1,2,3].includes(a.font??0))b.font=a.font!;if(sizes.includes(a.size??0))b.size=a.size!;if(a.align==='left'||a.align==='center'||a.align==='right')b.align=a.align;}return out;}
export function change(p:Presets,t:PresetTool,delta:Partial<Preset>):Presets{return normalize({...p,[t]:{...p[t],...delta}})}
export function readPresets(storage?:Pick<Storage,'getItem'>):Presets{try{return normalize(JSON.parse(storage?.getItem(storageKey)??'null'))}catch{return defaults()}}
export function savePresets(storage:Pick<Storage,'setItem'>|undefined,p:Presets):boolean{try{if(!storage)return false;storage.setItem(storageKey,JSON.stringify(normalize(p)));return true}catch{return false}}
export function menuLeft(anchorLeft:number,anchorWidth:number,rootWidth:number,menuWidth:number):number{return Math.max(8,Math.min(anchorLeft+(anchorWidth-menuWidth)/2,rootWidth-menuWidth-8))}

export function validFill(v:unknown):v is string{return v==='transparent'||typeof v==='string'&&/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v)}
export function fillColour(v:string):string{return validFill(v)&&v!=='transparent'?v.slice(0,7):'#ffffff'}
export function fillOpacity(v:string):number{return v==='transparent'?0:validFill(v)&&v.length===9?Math.round(parseInt(v.slice(7),16)*100/255):100}
export function withFillOpacity(v:string,n:number):string{if(!Number.isFinite(n))return v;const pct=Math.max(0,Math.min(100,n));return fillColour(v)+(pct===100?'':Math.round(pct*255/100).toString(16).padStart(2,'0'))}
export function recolourFill(v:string,c:string):string{return validColour(c)?withFillOpacity(c,v==='transparent'?100:fillOpacity(v)):v}
