export type PresenceView={page:number;bounds:[number,number,number,number];zoom:number;cursor?:{x:number;y:number}};
export function validPresenceView(raw:unknown):PresenceView|undefined{if(!raw||typeof raw!=='object')return;const v=raw as PresenceView;if(!Number.isSafeInteger(v.page)||v.page<1||!Array.isArray(v.bounds)||v.bounds.length!==4||!v.bounds.every(n=>Number.isFinite(n)&&Math.abs(n)<=1e7)||v.bounds[2]<=v.bounds[0]||v.bounds[3]<=v.bounds[1]||!Number.isFinite(v.zoom)||v.zoom<.1||v.zoom>10)return;const c=v.cursor;return {page:v.page,bounds:[...v.bounds],zoom:v.zoom,...(c&&Number.isFinite(c.x)&&Number.isFinite(c.y)&&Math.abs(c.x)<=1e7&&Math.abs(c.y)<=1e7?{cursor:{x:c.x,y:c.y}}:{})};}
const colours=['#24569a','#b45309','#087e78','#9333a5','#b91c1c','#437329','#475569','#7c3aed'];
export function participantColour(id:number){return colours[(id%colours.length+colours.length)%colours.length]}
export function peerViews(people:Participant[],self:number,page:number){return people.filter(p=>p.id!==self&&p.view?.page===page);}
export type Participant = {id:number;name:string;role:'admin'|'tutor'|'student';can_edit:boolean;view?:PresenceView;guest?:boolean;board_role?:'editor'|'reviewer'|'reader'};
export type PresenceNotice = {id:string;name:string;kind:'join'|'leave'};
export function parsePresence(value:unknown):Participant[]{
 if(!value||typeof value!=='object'||!Array.isArray((value as {participants?:unknown}).participants))throw Error('Invalid presence response');
 const list=(value as {participants:unknown[]}).participants;
 if(list.length>100)throw Error('Presence limit exceeded');
 const ids=new Set<number>();return list.map(raw=>{
  if(!raw||typeof raw!=='object')throw Error('Invalid participant');const p=raw as Participant;
  if(!Number.isSafeInteger(p.id)||p.id<1||typeof p.name!=='string'||!p.name.trim()||p.name.length>120||!['admin','tutor','student'].includes(p.role)||typeof p.can_edit!=='boolean'||ids.has(p.id))throw Error('Invalid participant');
  ids.add(p.id);return {id:p.id,name:p.name,role:p.role,can_edit:p.can_edit,view:validPresenceView(p.view),guest:p.guest===true,board_role:['editor','reviewer','reader'].includes(p.board_role??'')?p.board_role:undefined};
 });
}
export function presenceChanges(previous:Participant[]|null,next:Participant[],self:number,seq:number):PresenceNotice[]{
 if(!previous)return [];const old=new Map(previous.map(p=>[p.id,p])),current=new Map(next.map(p=>[p.id,p]));
 return [...next.filter(p=>p.id!==self&&!old.has(p.id)).map(p=>({id:`${seq}:join:${p.id}`,name:p.name,kind:'join' as const})),...previous.filter(p=>p.id!==self&&!current.has(p.id)).map(p=>({id:`${seq}:leave:${p.id}`,name:p.name,kind:'leave' as const}))];
}
export function initials(name:string){return name.trim().split(/\s+/).filter(Boolean).slice(0,2).map(s=>Array.from(s)[0]?.toUpperCase()??'').join('')||'G';}
