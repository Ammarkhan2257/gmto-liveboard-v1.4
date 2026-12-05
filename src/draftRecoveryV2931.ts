// Explicit, staff-only recovery files. Never writes to browser storage.
import {sceneKey} from './onlineApi';
export const MAX_SCENE_BYTES=8*1024*1024;
export const MAX_RECOVERY_BYTES=20*1024*1024;
export type Scope={origin:string;account:number;board:number;page:number};
export type Recovery={format:'gmto-recovery';version:1;scope:Scope;base:number;baseHash:string;operation:string;scene:string;createdAt:string};
const positive=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>0;
const revision=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
const plain=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const bytes=(s:string)=>new TextEncoder().encode(s).byteLength;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function checkScope(s:unknown):s is Scope{return plain(s)&&typeof s.origin==='string'&&s.origin.length<=512&&positive(s.account)&&positive(s.board)&&positive(s.page);}
function checkScene(raw:unknown):raw is string{
 if(typeof raw!=='string'||bytes(raw)>MAX_SCENE_BYTES)return false;
 try{const s=JSON.parse(raw);return plain(s)&&s.type==='excalidraw'&&s.version===2&&Array.isArray(s.elements)&&plain(s.files)&&plain(s.appState);}catch{return false;}
}
export async function fingerprint(raw:string):Promise<string>{
 if(!globalThis.crypto?.subtle)throw Error('Recovery files require HTTPS or localhost.');
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),x=>x.toString(16).padStart(2,'0')).join('');
}
export async function buildRecovery(scope:Scope,base:number,baseScene:string,scene:string):Promise<string>{
 if(!checkScope(scope)||!revision(base)||!checkScene(baseScene)||!checkScene(scene))throw Error('Invalid or oversized recovery snapshot. Export the ordinary draft instead.');
 const record:Recovery={format:'gmto-recovery',version:1,scope,base,baseHash:await fingerprint(baseScene),operation:crypto.randomUUID(),scene,createdAt:new Date().toISOString()};
 const raw=JSON.stringify(record);if(bytes(raw)>MAX_RECOVERY_BYTES)throw Error('Recovery file too large. Export the ordinary draft instead.');return raw;
}
export function parseRecovery(raw:string,expected:Scope):Recovery{
 if(typeof raw!=='string'||bytes(raw)>MAX_RECOVERY_BYTES)throw Error('Recovery file is too large.');
 let x:unknown;try{x=JSON.parse(raw);}catch{throw Error('Invalid recovery file.');}
 if(!plain(x)||x.format!=='gmto-recovery'||x.version!==1||!checkScope(x.scope)||!revision(x.base)||typeof x.baseHash!=='string'||!/^[a-f0-9]{64}$/.test(x.baseHash)||typeof x.operation!=='string'||!uuid.test(x.operation)||!checkScene(x.scene)||typeof x.createdAt!=='string'||x.createdAt.length>40||!Number.isFinite(Date.parse(x.createdAt)))throw Error('Invalid or unsupported GMTO recovery file.');
 if(!checkScope(expected)||x.scope.origin!==expected.origin||x.scope.account!==expected.account||x.scope.board!==expected.board||x.scope.page!==expected.page)throw Error('This recovery file belongs to a different site, account, board or page.');
 return {format:'gmto-recovery',version:1,scope:x.scope,base:x.base,baseHash:x.baseHash,operation:x.operation,scene:x.scene,createdAt:x.createdAt};
}
export async function recoveryDecision(file:Recovery,current:{id:number;revision:number;scene:string|null;can_edit:boolean}):Promise<'already-saved'|'restore'> {
 if(current.id!==file.scope.page||current.can_edit!==true||!revision(current.revision)||!checkScene(current.scene))throw Error('Current page is unavailable or read-only. No recovery was applied.');
 if(sceneKey(current.scene)===sceneKey(file.scene))return 'already-saved';
 if(current.revision!==file.base||await fingerprint(current.scene)!==file.baseHash)throw Error('The saved board has changed since this draft. Nothing was overwritten. Keep the file and reconcile the draft manually.');
 return 'restore';
}
export function recoveryRequest(file:Recovery){return {base:file.base,operation:file.operation,scene:file.scene,strict_base:true};}
/** Reject stale, wrong-page or incomplete reads before replacing the local scene. */
export function validatePageReply(data:unknown,id:number,minRevision:number,since?:number):void{
 if(!plain(data)||data.id!==id||!revision(data.revision)||data.revision<minRevision||typeof data.can_edit!=='boolean'||(data.scene===null?(since===undefined||data.revision!==since):!checkScene(data.scene)))throw Error('Invalid or stale page response. Local scene retained.');
}
