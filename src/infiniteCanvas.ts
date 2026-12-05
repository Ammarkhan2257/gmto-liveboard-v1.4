// Geometry and preflight for one-scene online boards. No engine or server dependency.
export type Bounds=readonly [number,number,number,number];
export type CanvasElement={id:string;type:string;x:number;y:number;width:number;height:number;isDeleted?:boolean;locked?:boolean;index?:unknown;fileId?:string|null;frameId?:string|null;containerId?:string|null;groupIds?:readonly string[];boundElements?:readonly {id:string}[]|null;startBinding?:{elementId:string}|null;endBinding?:{elementId:string}|null;[key:string]:unknown};
export type CanvasScene={type:'excalidraw';version:number;elements:CanvasElement[];files:Record<string,unknown>;appState:Record<string,unknown>;[key:string]:unknown};
export const CANVAS_LIMITS={sceneBytes:8*1024*1024,requestBytes:Math.floor(7.75*1024*1024),elements:10000,files:100,coordinate:1000000,gap:100,exportSheets:60} as const;
export function readScene(raw:string):CanvasScene{
 const s=JSON.parse(raw) as CanvasScene;
 if(!s||s.type!=='excalidraw'||!Array.isArray(s.elements)||!s.files||typeof s.files!=='object'||Array.isArray(s.files)||!s.appState||typeof s.appState!=='object'||Array.isArray(s.appState))throw Error('Invalid board scene.');
 return s;
}
function checked(b:Bounds):Bounds{if(b.length!==4||!b.every(Number.isFinite)||b[2]<b[0]||b[3]<b[1])throw Error('Invalid canvas bounds.');return b;}
export function preflightScene(raw:string):void{
 const s=readScene(raw);const bytes=new TextEncoder();
 if(bytes.encode(raw).length>CANVAS_LIMITS.sceneBytes||bytes.encode(JSON.stringify({base:2147483647,operation:'00000000-0000-4000-8000-000000000000',scene:raw})).length>CANVAS_LIMITS.requestBytes)throw Error('Board storage limit reached (8 MiB). Import fewer PDF pages or use a new lesson. Nothing was imported.');
 if(s.elements.length>CANVAS_LIMITS.elements||Object.keys(s.files).length>CANVAS_LIMITS.files)throw Error('Board object or image limit reached. Nothing was imported.');
 for(const e of s.elements){if(![e.x,e.y,e.width,e.height].every(n=>Number.isFinite(n)&&Math.abs(n)<=CANVAS_LIMITS.coordinate))throw Error('Canvas coordinate limit reached. Nothing was imported.');}
}
export function appendPdfScenes(baseRaw:string,imports:readonly string[],bounds:(elements:CanvasElement[])=>Bounds):{raw:string;addedIds:string[]}{
 const base=readScene(baseRaw);const occupied=base.elements.filter(e=>!e.isDeleted);const old=occupied.length?checked(bounds(occupied)):null;
 const x=old?old[0]:0;let y=old?old[3]+CANVAS_LIMITS.gap:0;
 const elements=[...base.elements];const files={...base.files};const ids=new Set(elements.map(e=>e.id));const addedIds:string[]=[];
 for(const raw of imports){const page=readScene(raw);const live=page.elements.filter(e=>!e.isDeleted);
  if(live.length!==1||live[0].type!=='image'||!live[0].fileId||!Object.prototype.hasOwnProperty.call(page.files,live[0].fileId))throw Error('Expected one rendered PDF image per page.');
  const b=checked(bounds(live));const image=live[0];if(b[3]<=b[1]||b[2]<=b[0])throw Error('Invalid PDF image dimensions.');
  if(ids.has(image.id))throw Error('Object ID collision; import stopped.');ids.add(image.id);
  for(const [id,data] of Object.entries(page.files)){if(Object.prototype.hasOwnProperty.call(files,id))throw Error('Image ID collision; import stopped.');files[id]=data;}
  const next={...image,x:image.x+x-b[0],y:image.y+y-b[1],index:null,locked:true};elements.push(next);addedIds.push(next.id);y+=b[3]-b[1]+CANVAS_LIMITS.gap;
 }
 const raw=JSON.stringify({...base,elements,files});preflightScene(raw);return {raw,addedIds};
}
// Keep bound/grouped elements together and never split overlapping vertical content.
export function exportBands(elements:CanvasElement[],bounds:(elements:CanvasElement[])=>Bounds):CanvasElement[][]{
 const live=elements.filter(e=>!e.isDeleted);if(!live.length)return [];
 const ids=new Map(live.map((e,i)=>[e.id,i]));const parent=live.map((_,i)=>i);function root(i:number):number{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;}
 function union(a:number,b:number){const ra=root(a),rb=root(b);if(ra!==rb)parent[rb]=ra;}
 const groups=new Map<string,number>();live.forEach((e,i)=>{for(const g of e.groupIds??[]){const first=groups.get(g);if(first===undefined)groups.set(g,i);else union(i,first);}for(const id of [e.frameId,e.containerId,e.startBinding?.elementId,e.endBinding?.elementId,...(e.boundElements??[]).map(b=>b.id)]){if(id&&ids.has(id))union(i,ids.get(id)!);}});
 const components=new Map<number,CanvasElement[]>();live.forEach((e,i)=>{const k=root(i);const c=components.get(k)??[];c.push(e);components.set(k,c);});
 const parts=[...components.values()].map(els=>({els,b:checked(bounds(els))})).sort((a,b)=>a.b[1]-b.b[1]);
 const bands:{ids:Set<string>;bottom:number;top:number}[]=[];
 for(const p of parts){const last=bands[bands.length-1];if(last&&(p.b[1]<=last.bottom+24||Math.max(last.bottom,p.b[3])-last.top<=1000)){for(const e of p.els)last.ids.add(e.id);last.bottom=Math.max(last.bottom,p.b[3]);}else bands.push({ids:new Set(p.els.map(e=>e.id)),bottom:p.b[3],top:p.b[1]});}
 // Retain original layer order inside each render group. No duplicate or missing elements.
 const membership=new Map<string,number>();bands.forEach((b,i)=>b.ids.forEach(id=>membership.set(id,i)));const result=bands.map(()=>[] as CanvasElement[]);for(const e of live)result[membership.get(e.id)!].push(e);return result;
}
export function printSlices(width:number,height:number):{scale:number;pages:number;contentHeight:number}{
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw Error('Invalid export image size.');
 const contentHeight=801.89;const scale=Math.min(.75,555.28/width);const pages=Math.max(1,Math.ceil(height*scale/contentHeight));if(pages>CANVAS_LIMITS.exportSheets)throw Error('Board exceeds PDF sheet limit.');return {scale,pages,contentHeight};
}

// Non-destructive legacy conversion: preserve each complete scene, with no ID rewrites.
// Abort ambiguous backgrounds or identity collisions rather than silently alter saved data.
export function mergeLegacyScenes(sources:readonly string[],bounds:(elements:CanvasElement[])=>Bounds):string{
 if(sources.length<2)throw Error('A continuous copy is only needed for older multi-page boards.');
 const scenes=sources.map(readScene);const first=scenes[0];const bg=first.appState.viewBackgroundColor??'#ffffff';const elements:CanvasElement[]=[];const files:Record<string,unknown>={};const seen=new Set<string>(),groups=new Set<string>();let y=0;
 for(const scene of scenes){if((scene.appState.viewBackgroundColor??'#ffffff')!==bg)throw Error('Pages have different backgrounds. Export the original or align backgrounds before making a continuous copy.');
  const live=scene.elements.filter(e=>!e.isDeleted);const b=live.length?checked(bounds(live)):null;const localGroups=new Set(scene.elements.flatMap(e=>e.groupIds??[]));for(const g of localGroups){if(groups.has(g))throw Error('Group identity collision; original preserved.');groups.add(g);}
  for(const e of scene.elements){if(seen.has(e.id))throw Error('Object identity collision; original preserved.');seen.add(e.id);elements.push({...e,x:e.x-(b?.[0]??0),y:e.y+y-(b?.[1]??0),index:null});}
  for(const [id,data] of Object.entries(scene.files)){if(Object.prototype.hasOwnProperty.call(files,id)&&JSON.stringify(files[id])!==JSON.stringify(data))throw Error('Image identity collision; original preserved.');files[id]=data;}
  if(b)y+=b[3]-b[1]+CANVAS_LIMITS.gap;
 }
 const raw=JSON.stringify({...first,elements,files,appState:{viewBackgroundColor:bg}});preflightScene(raw);return raw;
}
