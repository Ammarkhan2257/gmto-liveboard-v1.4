export type Revision={revision:number;created_at:string;actor:string;restored_from:number|null};
export type History={page_id:number;current_revision:number;can_restore:boolean;retention:number;revisions:Revision[]};
export type RevisionPreview={page_id:number;revision:number;current_revision:number;scene:string;fingerprint:string;can_restore:boolean};
export type RestoreRequest={revision:number;expected:number;fingerprint:string;operation:string;confirmed:true};
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const rev=(v:unknown):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=4294967295;
const hash=/^[a-f0-9]{64}$/;
const max=8*1024*1024;
const fail=():never=>{throw Error('Invalid or stale revision response. No changes made.');};
export function validateHistory(v:unknown,page:number):History{
 if(!object(v)||v.page_id!==page||!rev(v.current_revision)||typeof v.can_restore!=='boolean'||v.retention!==21||!Array.isArray(v.revisions)||v.revisions.length>21)return fail();
 let previous=v.current_revision+1;
 for(const r of v.revisions){
  if(!object(r)||!rev(r.revision)||r.revision>=previous||typeof r.created_at!=='string'||r.created_at.length>80||typeof r.actor!=='string'||r.actor.length>255||!(r.restored_from===null||rev(r.restored_from)&&r.restored_from<r.revision))return fail();
  previous=r.revision;
 }
 if(v.revisions.length&&v.revisions[0].revision!==v.current_revision)return fail();
 return v as unknown as History;
}
export async function validateRevisionPreview(v:unknown,page:number,revision:number):Promise<RevisionPreview>{
 if(!object(v)||v.page_id!==page||v.revision!==revision||!rev(v.current_revision)||revision>v.current_revision||typeof v.scene!=='string'||new TextEncoder().encode(v.scene).byteLength>max||typeof v.fingerprint!=='string'||!hash.test(v.fingerprint)||typeof v.can_restore!=='boolean')return fail();
 const scene:unknown=JSON.parse(v.scene);
 if(!object(scene)||scene.type!=='excalidraw'||scene.version!==2||!Array.isArray(scene.elements)||scene.elements.length>10000||!object(scene.files)||Object.keys(scene.files).length>100||!object(scene.appState))return fail();
 if(await revisionFingerprint(v.scene)!==v.fingerprint)return fail();
 return v as unknown as RevisionPreview;
}
export async function revisionFingerprint(raw:string):Promise<string>{
 if(!globalThis.crypto?.subtle)throw Error('Revision preview requires a secure connection (HTTPS or localhost).');
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),b=>b.toString(16).padStart(2,'0')).join('');
}
export function restoreAllowed(p:RevisionPreview|null,page:number,liveRevision:number,clean:boolean):boolean {
 return !!p&&clean&&p.page_id===page&&p.can_restore&&p.current_revision===liveRevision&&p.revision<liveRevision;
}
export function createRestoreRequest(p:RevisionPreview,operation:string):RestoreRequest{
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(operation)||!hash.test(p.fingerprint)||!p.can_restore||p.revision>=p.current_revision)return fail();
 return {revision:p.revision,expected:p.current_revision,fingerprint:p.fingerprint,operation,confirmed:true};
}
