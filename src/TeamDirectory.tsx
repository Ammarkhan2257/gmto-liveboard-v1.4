import {ProjectHandover} from './ProjectHandover';
import {AccountLifecycle} from './AccountLifecycle';
import {StaffInvitations} from './StaffInvitations';
import {useEffect,useMemo,useRef,useState} from 'react';
import {api} from './onlineApi';
import './gmto-team-v2919.css';

type Account={id:number;name:string;role:'admin'|'tutor'|'student';email?:string;enabled?:boolean|number|null};
type Project={id:number;title:string};
type Action=(path:string,data:unknown,after:(result:{id?:number})=>Promise<void>)=>Promise<void>;
type Status='active'|'disabled'|'unknown';
export function accountStatus(value:Account['enabled']):Status {
 return value===true||value===1?'active':value===false||value===0?'disabled':'unknown';
}
const roleName=(role:Account['role'])=>role==='admin'?'Administrator':role==='tutor'?'Tutor':'Student';
const statusName=(u:Account)=>({active:'Enabled',disabled:'Disabled',unknown:'Unknown'})[accountStatus(u.enabled)];
const initials=(name:string)=>name.trim().split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase()||'?';
export function TeamDirectory({actor,users,rooms,busy,action,refresh,close}:{actor:Account;users:Account[];rooms:Project[];busy:boolean;action:Action;refresh:()=>Promise<void>;close:()=>void}){
 const [tab,setTab]=useState<'directory'|'assignments'|'invitations'|'security'|'handover'>('directory'),[query,setQuery]=useState(''),[role,setRole]=useState('all'),[status,setStatus]=useState('all'),[project,setProject]=useState<number|null>(null),[snapshot,setSnapshot]=useState<{project:number;ids:number[]}|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState(''),[revision,reload]=useState(0),[refreshing,setRefreshing]=useState(false);
 const mounted=useRef(false);useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 const available=rooms.some(r=>r.id===project);
 const selected=project!==null&&available?project:null;
 const ordered=useMemo(()=>[...users].sort((a,b)=>a.name.localeCompare(b.name,undefined,{sensitivity:'base',numeric:true})||a.id-b.id),[users]);
 const visible=ordered.filter(u=>{const q=query.trim().toLowerCase();return (!q||`${u.name} ${u.email??''}`.toLowerCase().includes(q))&&(role==='all'||u.role===role)&&(status==='all'||accountStatus(u.enabled)===status);});
 useEffect(()=>{if(actor.role!=='admin'||tab!=='assignments'||selected===null){setSnapshot(null);setLoading(false);setError('');return;}let live=true;setSnapshot(null);setLoading(true);setError('');api<number[]>(`/rooms/${selected}/members`).then(ids=>{if(!Array.isArray(ids)||!ids.every(id=>Number.isSafeInteger(id)&&id>0))throw Error('Invalid member list returned by server.');if(live)setSnapshot({project:selected,ids});}).catch(e=>{if(live)setError(e instanceof Error?e.message:String(e));}).finally(()=>{if(live)setLoading(false);});return()=>{live=false;};},[actor.id,actor.role,tab,selected,revision]);
 const blocked=busy||refreshing;
 if(actor.role!=='admin')return null;
 const ids=snapshot?.project===selected?snapshot.ids:[];
 const ready=selected!==null&&snapshot?.project===selected&&!loading&&!error;
 const unknownCount=ids.filter(id=>!users.some(u=>u.id===id)).length;
 const counts={total:users.length,enabled:users.filter(u=>accountStatus(u.enabled)==='active').length,disabled:users.filter(u=>accountStatus(u.enabled)==='disabled').length,unknown:users.filter(u=>accountStatus(u.enabled)==='unknown').length};
 async function refreshDirectory(){if(blocked)return;setRefreshing(true);setError('');try{await refresh();if(mounted.current)reload(v=>v+1);}catch(e){if(mounted.current)setError(e instanceof Error?e.message:String(e));}finally{if(mounted.current)setRefreshing(false);}}
 function changeAssignment(u:Account,assigned:boolean){
  if(blocked||!ready||selected===null||u.role==='admin'||(assigned&&accountStatus(u.enabled)!=='active'))return;
  const target=rooms.find(r=>r.id===selected);if(!target)return;
  if(!window.confirm(`${assigned?'Assign':'Remove'} ${u.name} ${assigned?'to':'from'} ${target.title}? ${assigned?'This grants project access under existing permissions.':'This removes project membership. Live-session revocation is not yet verified; use test accounts only.'}`))return;
  const roomId=selected;
  void action(`/rooms/${roomId}/members`,{user_id:u.id,assigned},async()=>{
   try{const next=await api<number[]>(`/rooms/${roomId}/members`);if(!Array.isArray(next)||!next.every(id=>Number.isSafeInteger(id)&&id>0)||next.includes(u.id)!==assigned)throw Error('Membership could not be confirmed. Refresh before retrying.');if(mounted.current)setSnapshot({project:roomId,ids:next});await refresh();}
   catch(e){if(mounted.current){setSnapshot(null);setError('Membership refresh failed. Reload before making another change.');}throw e;}
  });
 }
 return <section className="gm-team" aria-label="Team management">
  <div className="gm-team-heading"><div><h2>Team management</h2><p>Manage existing LiveBoard accounts and project assignments.</p></div><div className="gm-team-actions"><button className="gm-btn" disabled={blocked} onClick={()=>void refreshDirectory()}>{refreshing?'Refreshing…':'Refresh'}</button><button className="gm-btn" disabled={blocked} onClick={close}>Close</button></div></div>
  <div className="gm-team-summary" aria-label="Accounts returned by server">{[['Listed accounts',counts.total],['Enabled',counts.enabled],['Disabled',counts.disabled],['Unknown status',counts.unknown]].map(([label,count])=><div key={label}><span>{label}</span><strong>{count}</strong></div>)}</div>
  <p className="gm-team-caption">Counts refer to the returned directory (existing API limit: 500 accounts). Enabled means the account is permitted to sign in; it does not indicate online presence.</p>
  <div className="gm-team-tabs" aria-label="Team sections"><button className="gm-btn" aria-pressed={tab==='directory'} disabled={blocked} onClick={()=>{setTab('directory');setError('');}}>Directory</button><button className="gm-btn" aria-pressed={tab==='assignments'} disabled={blocked} onClick={()=>{setTab('assignments');setError('');}}>Project assignments</button><button className="gm-btn" aria-pressed={tab==='invitations'} disabled={blocked} onClick={()=>{setTab('invitations');setError('');}}>Invitations</button><button className="gm-btn" aria-pressed={tab==='security'} disabled={blocked} onClick={()=>{setTab('security');setError('');}}>Account security</button><button className="gm-btn" aria-pressed={tab==='handover'} disabled={blocked} onClick={()=>{setTab('handover');setError('');}}>Project handover</button></div>
  {error&&<p className="gm-notice error" role="alert">{error}</p>}
  {tab==='handover'?<ProjectHandover users={users} refresh={refresh} disabled={blocked}/>:tab==='security'?<AccountLifecycle users={users} refresh={refresh} disabled={blocked}/>:tab==='invitations'?<StaffInvitations rooms={rooms} refresh={refresh} disabled={blocked}/>:<div className="gm-team-filters"><label>Search accounts<input value={query} onChange={e=>setQuery(e.target.value)} type="search" placeholder="Name or email"/></label><label>Role<select aria-label="Role" value={role} onChange={e=>setRole(e.target.value)}><option value="all">All roles</option><option value="admin">Administrator</option><option value="tutor">Tutor</option><option value="student">Student</option></select></label><label>Status<select aria-label="Status" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All statuses</option><option value="active">Enabled</option><option value="disabled">Disabled</option><option value="unknown">Unknown</option></select></label></div>}
  {tab==='assignments'&&<div className="gm-team-project"><label>Project<select aria-label="Project" value={selected??''} disabled={blocked} onChange={e=>{setSnapshot(null);setError('');setProject(e.target.value?Number(e.target.value):null);}}><option value="">Choose a project</option>{[...rooms].sort((a,b)=>a.title.localeCompare(b.title)).map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select></label><button className="gm-btn" disabled={blocked||selected===null||loading} onClick={()=>reload(v=>v+1)}>Reload members</button><p className="gm-team-caption">Administrators already have organization-level access. Only existing tutor and student project memberships can be changed here.</p>{loading&&<p role="status">Loading members…</p>}{ready&&<p role="status">{ids.length} assigned account{ids.length===1?'':'s'}{unknownCount?` · ${unknownCount} not in returned directory`:''}</p>}</div>}
  {(tab==='directory'||ready)&&<div className="gm-team-table-wrap"><table className="gm-team-table"><thead><tr><th scope="col">Account</th><th scope="col">Role</th><th scope="col">Status</th>{tab==='assignments'&&<th scope="col">Project access</th>}</tr></thead><tbody>{visible.map(u=><tr key={u.id}><td><div className="gm-team-person"><span className="gm-team-avatar" aria-hidden="true">{initials(u.name)}</span><div><b>{u.name}{u.id===actor.id?' (you)':''}</b><small>{u.email||'Email unavailable'}</small></div></div></td><td>{roleName(u.role)}</td><td><span className={'gm-team-status '+accountStatus(u.enabled)}>{statusName(u)}</span></td>{tab==='assignments'&&<td>{u.role==='admin'?<span className="gm-team-caption">Organization access</span>:<button className="gm-btn" disabled={blocked||(!ids.includes(u.id)&&accountStatus(u.enabled)!=='active')} aria-label={`${ids.includes(u.id)?'Remove':'Assign'} ${u.name}`} onClick={()=>changeAssignment(u,!ids.includes(u.id))}>{ids.includes(u.id)?'Remove':'Assign'}</button>}</td>}</tr>)}</tbody></table>{!visible.length&&<p className="gm-team-empty">No matching accounts.</p>}</div>}
  {tab==='directory'&&<p className="gm-team-caption">Showing {visible.length} of {users.length} returned accounts. Use Invitations to add tutors and Account security to review verification, sign-in and account status.</p>}
 </section>;
}
