// Conservative actions: never mutate locked objects, bound elements or frame relationships.
export type ActionElement={id:string;type:string;locked:boolean;isDeleted:boolean;groupIds:readonly string[];x:number;y:number;version:number;versionNonce:number;updated:number;index:unknown;frameId?:string|null;containerId?:string|null;boundElements?:readonly unknown[]|null;startBinding?:unknown;endBinding?:unknown};
export function safeSelection<T extends ActionElement>(all:readonly T[],ids:readonly string[]):boolean{
 const set=new Set(ids), chosen=all.filter(e=>!e.isDeleted&&set.has(e.id));
 if(!chosen.length||chosen.length!==set.size||chosen.some(e=>e.locked||e.frameId||e.containerId||e.boundElements?.length||e.startBinding||e.endBinding||['frame','magicframe'].includes(e.type)))return false;
 const groups=new Set(chosen.flatMap(e=>[...e.groupIds]));
 return !all.some(e=>!e.isDeleted&&!set.has(e.id)&&(e.groupIds.some(g=>groups.has(g))||(e.containerId&&set.has(e.containerId))||(e.frameId&&set.has(e.frameId))));
}
const nonce=()=>crypto.getRandomValues(new Uint32Array(1))[0]&0x7fffffff;
export function duplicateSelection<T extends ActionElement>(all:readonly T[],ids:readonly string[]):{elements:T[];selected:string[]}{
 if(!safeSelection(all,ids)||all.length+ids.length>10000)throw Error('Cannot duplicate this selection.');
 const set=new Set(ids),groups=new Map<string,string>();
 const copies=all.filter(e=>set.has(e.id)).map(e=>{const groupIds=e.groupIds.map(g=>{if(!groups.has(g))groups.set(g,crypto.randomUUID());return groups.get(g)!});return {...e,id:crypto.randomUUID(),groupIds,x:e.x+24,y:e.y+24,index:null,version:1,versionNonce:nonce(),updated:Date.now()} as T;});
 return {elements:[...all,...copies],selected:copies.map(e=>e.id)};
}
export function deleteSelection<T extends ActionElement>(all:readonly T[],ids:readonly string[]):{elements:T[];selected:string[]}{
 if(!safeSelection(all,ids))throw Error('Cannot delete this selection.');const set=new Set(ids);
 return {elements:all.map(e=>set.has(e.id)?{...e,isDeleted:true,version:e.version+1,versionNonce:nonce(),updated:Date.now()}:e),selected:[]};
}
export type LayerAction='front'|'back'|'forward'|'backward';
export function arrangeSelection<T extends ActionElement>(all:readonly T[],ids:readonly string[],action:LayerAction):T[]{
 if(!safeSelection(all,ids))throw Error('Cannot arrange this selection.');const set=new Set(ids);let next=[...all];
 if(action==='front'||action==='back'){const picked=next.filter(e=>set.has(e.id)),rest=next.filter(e=>!set.has(e.id));next=action==='front'?[...rest,...picked]:[...picked,...rest];}
 else if(action==='forward'){for(let i=next.length-2;i>=0;i--)if(set.has(next[i].id)&&!set.has(next[i+1].id)&&!next[i+1].isDeleted&&!next[i+1].locked&&!next[i+1].groupIds.length&&!next[i+1].frameId&&!next[i+1].containerId&&!next[i+1].boundElements?.length&&!next[i+1].startBinding&&!next[i+1].endBinding){[next[i],next[i+1]]=[next[i+1],next[i]];}}
 else{for(let i=1;i<next.length;i++)if(set.has(next[i].id)&&!set.has(next[i-1].id)&&!next[i-1].isDeleted&&!next[i-1].locked&&!next[i-1].groupIds.length&&!next[i-1].frameId&&!next[i-1].containerId&&!next[i-1].boundElements?.length&&!next[i-1].startBinding&&!next[i-1].endBinding){[next[i],next[i-1]]=[next[i-1],next[i]];}}
 if(next.every((e,i)=>e===all[i]))return [...all];return next.map(e=>set.has(e.id)?{...e,index:null,version:e.version+1,versionNonce:nonce(),updated:Date.now()}:e);
}
