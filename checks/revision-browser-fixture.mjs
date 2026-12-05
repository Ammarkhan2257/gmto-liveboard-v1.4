import {readFileSync,writeFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
const root=process.argv[2],out=process.argv[3];
const js=name=>stripTypeScriptTypes(readFileSync(root+'/src/'+name,'utf8'),{mode:'strip'}).replace(/^import .*;\s*$/gm,'').replace(/\bexport\s+/g,'');
writeFileSync(out,js('revisionHistoryV2936.ts')+'\nconst {createElement:h,useEffect,useRef,useState}=React;\n'+js('RevisionHistoryDialog.ts')+`
const scene=JSON.stringify({type:'excalidraw',version:2,elements:[],appState:{viewBackgroundColor:'#fff'},files:{}});
const entry=(revision,restored_from=null)=>({revision,created_at:'2026-12-04T12:00:00Z',actor:'Ammar Khan — Classroom tutor',restored_from});
window.mock={fail:false,tampered:false,restores:[],rev:5};
function Fixture(){
 const [revision,setRevision]=useState(5),[clean,setClean]=useState(true),[open,setOpen]=useState(true);
 window.setRevision=setRevision;window.setClean=setClean;
 return h('div',{className:'lb-online-board wb-shell'},h('button',{onClick:()=>setOpen(true)},'Open version history'),open&&h(RevisionHistoryDialog,{page:1,pageTitle:'Physics · Energy and Forces — classroom notes',liveRevision:revision,clean,load:async()=>({page_id:1,current_revision:mock.rev,retention:21,can_restore:true,revisions:[entry(mock.rev),entry(mock.rev-1),entry(mock.rev-2,1)]}),preview:async(r)=>({page_id:1,revision:r,current_revision:mock.rev,scene:mock.tampered?scene+' ':scene,fingerprint:await revisionFingerprint(scene),can_restore:r<mock.rev}),render:async()=>{const canvas=document.createElement('canvas');canvas.width=640;canvas.height=400;const c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,640,400);c.fillStyle='#253b59';c.font='28px sans-serif';c.fillText('Energy and motion',44,65);c.font='22px sans-serif';c.fillText('E = ½mv²',44,115);c.strokeStyle='#3978cb';c.lineWidth=4;c.beginPath();c.moveTo(60,320);c.lineTo(590,320);c.moveTo(60,320);c.lineTo(60,150);c.moveTo(70,310);c.quadraticCurveTo(290,310,565,155);c.stroke();return {blob:await new Promise(r=>canvas.toBlob(r)),background:'#fff'}},restore:async(request)=>{mock.restores.push(request);if(mock.fail)throw Error('Conflict: newer saved version');mock.rev++;setRevision(mock.rev);return 'Restored as revision '+mock.rev;},onClose:()=>setOpen(false)}));
}
ReactDOM.createRoot(document.getElementById('root')).render(h(Fixture));`);
