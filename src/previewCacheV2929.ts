export type PreviewVersion={page_id:number;revision:number};
export type PreviewEntry=PreviewVersion & {blob:Blob|null;background:string};
export type PreviewReply={page_id?:number|null;revision:number|null;scene:string|null;unchanged?:boolean;viewer_id?:number};
export function validVersion(v:unknown):v is PreviewVersion {
 const x=v as Partial<PreviewVersion>|null;
 return !!x&&Number.isSafeInteger(x.page_id)&&Number(x.page_id)>0&&Number.isSafeInteger(x.revision)&&Number(x.revision)>=0;
}
export function previewPath(id:number,viewer:number,entry?:PreviewEntry){
 const q=new URLSearchParams({viewer:String(viewer)});
 if(validVersion(entry)){q.set('page_id',String(entry.page_id));q.set('revision',String(entry.revision));}
 return `/lessons/${id}/preview?${q}`;
}
export function confirmedReuse(reply:PreviewReply,entry:PreviewEntry|undefined,viewer:number){
 return !!entry&&reply.viewer_id===viewer&&reply.unchanged===true&&reply.scene===null&&validVersion(reply)&&reply.page_id===entry.page_id&&reply.revision===entry.revision;
}
// Blob-only cache in the current account/tab. Never persist scenes, tokens or object URLs.
export class PreviewCache {
 private entries=new Map<number,PreviewEntry>();
 private bytes=0;
 private tail=Promise.resolve();
 private maxEntries:number;private maxBytes:number;
 constructor(maxEntries=24,maxBytes=8*1024*1024){this.maxEntries=maxEntries;this.maxBytes=maxBytes;}
 get(id:number){const e=this.entries.get(id);if(e){this.entries.delete(id);this.entries.set(id,e);}return e;}
 delete(id:number){const e=this.entries.get(id);if(e){this.bytes-=e.blob?.size??0;this.entries.delete(id);}}
 clear(){this.entries.clear();this.bytes=0;}
 put(id:number,e:PreviewEntry){this.delete(id);if(!validVersion(e)||(e.blob?.size??0)>this.maxBytes||this.maxEntries<=0)return;this.entries.set(id,e);this.bytes+=e.blob?.size??0;while(this.entries.size>this.maxEntries||this.bytes>this.maxBytes){const first=this.entries.keys().next();if(first.done)break;this.delete(first.value);}}
 enqueue(task:()=>Promise<void>){const next=this.tail.then(task,task);this.tail=next.catch(()=>{});return next;}
}
