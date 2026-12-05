// Negotiated same-page response delta. No persistent cache, no public asset URLs.
const MAX=8*1024*1024;
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const own=(o:Record<string,unknown>,k:string)=>Object.hasOwn(o,k);
const validId=/^[A-Za-z0-9_-]{1,100}$/;
const validHash=/^[a-f0-9]{64}$/;
const validMime=/^image\/(png|jpeg|webp|gif)$/;
const bytes=(s:string)=>new TextEncoder().encode(s).byteLength;
const fail=():never=>{throw Error('Asset delta unavailable. Request a full authorized scene.');};
async function sha(raw:string):Promise<string>{
 if(!globalThis.crypto?.subtle)return fail();
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),x=>x.toString(16).padStart(2,'0')).join('');
}
function files(raw:string):Record<string,unknown>{
 if(bytes(raw)>MAX)return fail();
 const s:unknown=JSON.parse(raw);
 if(!plain(s)||s.type!=='excalidraw'||s.version!==2||!Array.isArray(s.elements)||!plain(s.appState)||!plain(s.files)||Object.keys(s.files).length>100)return fail();
 return s.files;
}
export type AssetDeltaPage={id:number;revision:number;scene:string|null;asset_delta?:unknown;asset_base?:unknown;asset_scene_hash?:unknown};
export function hasAssetDelta(data:AssetDeltaPage):boolean{
 return Object.hasOwn(data,'asset_delta')||Object.hasOwn(data,'asset_base')||Object.hasOwn(data,'asset_scene_hash');
}
export async function hydrateAssetDelta<T extends AssetDeltaPage>(data:T,page:number,baseRevision:number,baseScene:string):Promise<T>{
 if(!hasAssetDelta(data))return data;
 if(data.id!==page||data.asset_base!==baseRevision||!Number.isSafeInteger(data.revision)||data.revision<=baseRevision||typeof data.scene!=='string'||!plain(data.asset_delta)||typeof data.asset_scene_hash!=='string'||!validHash.test(data.asset_scene_hash))return fail();
 const refs=Object.entries(data.asset_delta);
 if(!refs.length||refs.length>100)return fail();
 const current=files(data.scene),base=files(baseScene);
 const replacements=new Map<string,string>();
 const verified=new Map<string,string>();
 let size=bytes(data.scene);
 for(const [id,hash] of refs){
  if(!validId.test(id)||typeof hash!=='string'||!validHash.test(hash)||!own(current,id)||!own(base,id))return fail();
  const a=current[id],b=base[id],token='gmto-asset-ref:'+hash+':'+id;
  if(!plain(a)||!plain(b)||a.id!==id||b.id!==id||a.dataURL!==token||typeof b.dataURL!=='string'||typeof a.mimeType!=='string'||!validMime.test(a.mimeType)||b.mimeType!==a.mimeType||!b.dataURL.startsWith('data:'+a.mimeType+';base64,'))return fail();
  const value=b.dataURL;
  if(verified.get(hash)!==value){if(await sha(value)!==hash)return fail();verified.set(hash,value);}
  const key=JSON.stringify(token),literal=JSON.stringify(value);
  size+=bytes(literal)-bytes(key);if(size>MAX)return fail();
  replacements.set(key,literal);
 }
 // Exact string-level substitution, not JSON stringify of the complete scene:
 // preserve original PHP bytes for recovery files and exact base fingerprints.
 const seen=new Set<string>();
 const restored=data.scene.replace(/"gmto-asset-ref:[a-f0-9]{64}:[A-Za-z0-9_-]{1,100}"/g,key=>{
  if(!replacements.has(key))return key;
  if(seen.has(key))return fail();seen.add(key);return replacements.get(key)!;
 });
 if(seen.size!==replacements.size||bytes(restored)>MAX||await sha(restored)!==data.asset_scene_hash)return fail();
 const hydrated=files(restored);
 for(const [id] of refs){const f=hydrated[id];if(!plain(f)||typeof f.dataURL!=='string'||!f.dataURL.startsWith('data:'))return fail();}
 const result={...data,scene:restored};delete result.asset_delta;delete result.asset_base;delete result.asset_scene_hash;
 return result;
}
