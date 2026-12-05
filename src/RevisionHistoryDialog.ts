import type {SyntheticEvent,ChangeEvent} from 'react';
import {createElement as h,useEffect,useRef,useState} from 'react';
import {validateHistory,validateRevisionPreview,restoreAllowed,createRestoreRequest} from './revisionHistoryV2936';
import type {History,RevisionPreview,RestoreRequest} from './revisionHistoryV2936';
import './gmto-history-v2936.css';
type Rendered={blob:Blob|null;background:string};
type Props={page:number;pageTitle:string;liveRevision:number;clean:boolean;load:(signal:AbortSignal)=>Promise<unknown>;preview:(revision:number,signal:AbortSignal)=>Promise<unknown>;render:(scene:string)=>Promise<Rendered>;restore:(request:RestoreRequest)=>Promise<string>;onClose:()=>void};
const error=(e:unknown)=>e instanceof Error?e.message:String(e);
const time=(raw:string)=>{const d=new Date(raw);return Number.isFinite(d.valueOf())?d.toLocaleString():raw;};
export function RevisionHistoryDialog(p:Props){
 const [history,setHistory]=useState<History|null>(null),[selected,setSelected]=useState<number|null>(null),[preview,setPreview]=useState<RevisionPreview|null>(null),[url,setUrl]=useState(''),[background,setBackground]=useState('#fff'),[loading,setLoading]=useState(true),[previewing,setPreviewing]=useState(false),[restoring,setRestoring]=useState(false),[confirmed,setConfirmed]=useState(false),[message,setMessage]=useState(''),[failed,setFailed]=useState(false),[reload,setReload]=useState(0);
 const alive=useRef(true),dialog=useRef<HTMLDialogElement|null>(null),restoreBusy=useRef(false),requestId=useRef('');
 const loadRef=useRef(p.load),previewRef=useRef(p.preview),renderRef=useRef(p.render);loadRef.current=p.load;previewRef.current=p.preview;renderRef.current=p.render;
 useEffect(()=>{alive.current=true;const node=dialog.current;if(node&&!node.open)node.showModal();return()=>{alive.current=false;};},[]);
 useEffect(()=>{const c=new AbortController();const timeout=setTimeout(()=>c.abort(),30000);let active=true;setLoading(true);setHistory(null);setSelected(null);setPreview(null);setConfirmed(false);setMessage('');setFailed(false);
  void loadRef.current(c.signal).then(raw=>{if(active)setHistory(validateHistory(raw,p.page));}).catch(e=>{if(active){setMessage(error(e));setFailed(true);}}).finally(()=>{clearTimeout(timeout);if(active)setLoading(false);});
  return()=>{active=false;clearTimeout(timeout);c.abort();};
 },[p.page,reload]);
 useEffect(()=>{const c=new AbortController();const timeout=setTimeout(()=>c.abort(),90000);let active=true;let objectUrl='';setPreview(null);setUrl('');setConfirmed(false);requestId.current='';setPreviewing(selected!==null);setBackground('#fff');
  if(selected!==null){setMessage('');setFailed(false);void (async()=>{try{
    const data=await validateRevisionPreview(await previewRef.current(selected,c.signal),p.page,selected);
    if(!active)return;const rendered=await renderRef.current(data.scene);if(!active)return;
    if(rendered.blob){objectUrl=URL.createObjectURL(rendered.blob);setUrl(objectUrl);}setBackground(rendered.background);setPreview(data);
   }catch(e){if(active){setMessage(error(e));setFailed(true);}}finally{clearTimeout(timeout);if(active)setPreviewing(false);}})();}
  return()=>{active=false;clearTimeout(timeout);c.abort();if(objectUrl)URL.revokeObjectURL(objectUrl);};
 },[p.page,selected,reload]);
 useEffect(()=>{setConfirmed(false);},[p.liveRevision,p.clean]);
 const stale=!!history&&history.current_revision!==p.liveRevision;
 const ready=!loading&&!previewing&&!restoring&&!stale&&preview?.revision===selected&&restoreAllowed(preview,p.page,p.liveRevision,p.clean);
 async function restore(){
  if(!ready||!confirmed||!preview||restoreBusy.current)return;
  restoreBusy.current=true;setRestoring(true);setMessage('');setFailed(false);
  try{if(!requestId.current)requestId.current=crypto.randomUUID();const result=await p.restore(createRestoreRequest(preview,requestId.current));if(alive.current){setMessage(result);setConfirmed(false);setPreview(null);setSelected(null);setHistory(null);}}
  catch(e){if(alive.current){setMessage(error(e));setFailed(true);setConfirmed(false);}}
  finally{restoreBusy.current=false;if(alive.current)setRestoring(false);}
 }
 const close=()=>{if(!restoreBusy.current)p.onClose();};
 return h('dialog',{className:'gm-history-dialog',ref:dialog,'aria-labelledby':'gm-history-title',onCancel:(e:SyntheticEvent<HTMLDialogElement>)=>{e.preventDefault();close();}},
  h('div',{className:'gm-history-inner'},
   h('header',{className:'gm-history-header'},h('div',null,h('span',{className:'gm-history-kicker'},'GMTO LIVEBOARD'),h('h2',{id:'gm-history-title'},'Version history'),h('p',{className:'gm-history-page'},p.pageTitle)),h('button',{type:'button',className:'gm-history-close','aria-label':'Close version history',disabled:restoring,onClick:close},'×')),
   h('div',{className:'gm-history-intro'},h('div',null,h('strong',null,'Current version · r'+p.liveRevision),h('span',null,'Recent saved changes for this page. Restoring creates a new version.')),h('button',{type:'button',className:'gm-history-secondary',disabled:loading||restoring,onClick:()=>setReload(n=>n+1)},'Refresh')),
   stale&&h('p',{className:'gm-history-alert',role:'status'},'The live board has changed. Refresh history before restoring.'),
   h('div',{className:'gm-history-content'},
    h('section',{className:'gm-history-list','aria-label':'Saved versions'},h('h3',null,'Saved versions'),loading?h('p',{role:'status'},'Loading saved versions…'):history?.revisions.length?history.revisions.map(r=>h('button',{type:'button',key:r.revision,className:'gm-history-item'+(selected===r.revision?' is-selected':''),'aria-pressed':selected===r.revision,disabled:restoring,onClick:()=>setSelected(r.revision)},
      h('div',{className:'gm-history-item-line'},h('strong',null,'Revision '+r.revision),r.revision===history.current_revision?h('span',{className:'gm-history-badge current'},'Current'):r.restored_from!==null?h('span',{className:'gm-history-badge'},'Restored'):null),h('span',{className:'gm-history-actor'},r.actor),h('time',null,time(r.created_at)),r.restored_from!==null&&h('small',null,'Restored from r'+r.restored_from))):h('p',null,history?'No retained versions.':'Refresh to load versions.')),
    h('section',{className:'gm-history-detail','aria-label':'Revision preview'},h('div',{className:'gm-history-detail-title'},h('h3',null,selected===null?'Preview':'Revision '+selected),h('span',null,'Read-only')),
      h('div',{className:'gm-history-preview',style:{background:preview?background:undefined}},previewing?h('p',{role:'status'},'Preparing preview…'):preview?(url?h('img',{src:url,alt:'Saved revision '+preview.revision}):h('p',{className:'gm-history-blank'},'Blank saved page')):h('p',null,'Select a saved version to preview it.')),
      preview&&h('p',{className:'gm-history-detail-note'},preview.revision===p.liveRevision?'This is the current saved version.':'This preview cannot edit the live board.'),
      !p.clean&&h('p',{className:'gm-history-alert'},'Save or export your current work, finish drawing and leave presenter-follow mode before restoring.'),
      ready&&h('label',{className:'gm-history-confirm'},h('input',{type:'checkbox',checked:confirmed,onChange:(e:ChangeEvent<HTMLInputElement>)=>setConfirmed(e.currentTarget.checked)}),h('span',null,'Restore r'+preview?.revision+' as a new version. The current saved version will remain in recent history.')),
      h('button',{type:'button',className:'gm-history-primary',disabled:!ready||!confirmed,onClick:()=>void restore()},restoring?'Restoring…':'Restore as new version'),
      message&&h('p',{className:failed?'gm-history-alert':'gm-history-success',role:failed?'alert':'status'},message))),
   h('footer',{className:'gm-history-footer'},'Recent history retains up to 21 revisions per page. This is not a permanent backup.')));
}
