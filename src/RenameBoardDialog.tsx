import {useEffect,useRef,useState} from 'react';
import './gmto-board-identity-v2910.css';
export function RenameBoardDialog({title,onRename,onClose}:{title:string;onRename:(name:string)=>Promise<void>;onClose:()=>void}){
 const [name,setName]=useState(title),[busy,setBusy]=useState(false),[error,setError]=useState('');const dialog=useRef<HTMLDialogElement>(null),input=useRef<HTMLInputElement>(null),locked=useRef(false);
 useEffect(()=>{const el=dialog.current;el?.showModal();input.current?.focus();input.current?.select();return()=>{el?.close()}},[]);
 const valid=!!name.trim()&&name.trim()!==title&&Array.from(name.trim()).length<=120;
 async function submit(){if(!valid||locked.current)return;locked.current=true;setBusy(true);setError('');try{await onRename(name.trim());onClose()}catch(e){setError(e instanceof Error?e.message:String(e));}finally{locked.current=false;setBusy(false)}}
 return <dialog ref={dialog} className="gm2910-rename" aria-labelledby="gm2910-rename-heading" onCancel={e=>{e.preventDefault();if(!locked.current)onClose()}}><form onSubmit={e=>{e.preventDefault();void submit()}}><header><h2 id="gm2910-rename-heading">Rename Board</h2><button type="button" aria-label="Close rename" disabled={busy} onClick={onClose}>×</button></header><div className="gm2910-rename-body"><label htmlFor="gm2910-name">Board name</label><input ref={input} id="gm2910-name" value={name} maxLength={120} disabled={busy} onChange={e=>setName(e.target.value)}/>{error&&<p role="alert">{error}</p>}</div><footer><button type="submit" className="gm2910-primary" disabled={!valid||busy}>{busy?'Renaming…':'Rename'}</button><button type="button" disabled={busy} onClick={onClose}>Cancel</button></footer></form></dialog>
}
