import assert from 'node:assert/strict';
import {sceneKey} from '../FRONTEND/src/onlineApi.ts';
import {restoredImagesPresent,unchangedImportBase,canReuseSceneKey} from '../FRONTEND/src/classroomPerformanceV2938.ts';
import {performance} from 'node:perf_hooks';
const original=raw=>{
 const s=JSON.parse(raw);
 const sort=v=>Array.isArray(v)?v.map(sort):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b)).map(([k,x])=>[k,sort(x)])):v;
 return JSON.stringify(sort({elements:s.elements,files:s.files,appState:{viewBackgroundColor:s.appState?.viewBackgroundColor??'#ffffff'}}));
};
let n=0;
function eq(a,b){assert.deepEqual(a,b);n++}
let seed=123;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed;};
for(let i=0;i<200;i++){
 const elements=Array.from({length:1+rand()%30},(_,j)=>{const x=Object.fromEntries([['id','e'+j],['x',rand()%1000],['y',rand()%1000],['locked',j%2===0],['groupIds',[null,'a']],['nested',JSON.parse('{"é":1,"é":2,"__proto__":{"a":2},"2":2,"10":10}')]].sort(()=>rand()%3-1));return x});
 const raw=JSON.stringify({elements,files:{a:{dataURL:'data:image/png;base64,AAAA',mimeType:'image/png'}},appState:{viewBackgroundColor:i%2?'#fff':'#001122',zoom:i}});
 const key=sceneKey(raw);eq(key,original(raw));eq(canReuseSceneKey({ready:true,key,draft:raw},raw),true);eq(canReuseSceneKey({ready:true,key,draft:raw},raw+' '),false);
}
for(const raw of ['{}','{"elements":null,"files":null,"appState":null}','{"elements":[{"é":2,"é":1}],"files":{"10":1,"2":2}}',JSON.stringify({elements:[Object.fromEntries(Array.from({length:70},(_,i)=>['longkey'+i,i]))],files:{}})])eq(sceneKey(raw),original(raw));
assert.throws(()=>sceneKey('bad'));n++;
const valid={id:'a',type:'image',fileId:'f'},scene={elements:[valid,{id:'b',type:'image',fileId:'g'}],files:{f:{},g:{}}};
const originalImages=(s,ids)=>ids.every(id=>s.elements.some(e=>e.id===id&&e.type==='image'&&!e.isDeleted&&!!e.fileId&&!!s.files[e.fileId]));
for(const s of [scene,{...scene,files:{}},{...scene,elements:[{...valid,isDeleted:true}]},{...scene,elements:[{...valid,type:'rectangle'}]},{...scene,elements:[{...valid,fileId:''}]},{...scene,elements:[{...valid,isDeleted:true},valid]}])for(const ids of [[],['a'],['a','a'],['a','b'],['missing']])eq(restoredImagesPresent(s,ids),originalImages(s,ids));
const base={page:1,rev:3,draft:'raw',baseScene:'base'},clean={...base,dirty:false,blocked:false,down:false,editing:false,canEdit:true};
eq(unchangedImportBase(clean,base),true);
for(const c of [{page:2},{rev:4},{draft:'new'},{baseScene:'new'},{dirty:true},{blocked:true},{down:true},{editing:true},{canEdit:false}])eq(unchangedImportBase({...clean,...c},base),false);
eq(canReuseSceneKey({ready:false,key:'k',draft:'x'},'x'),false);eq(canReuseSceneKey({ready:true,key:'',draft:'x'},'x'),false);eq(canReuseSceneKey({ready:true,key:'k',draft:'x'},'y'),false);
console.log('PASS',n,'exact semantic checks (canonical scene keys, repeated raw scenes, PDF images and post-read guard)');
const elements=Array.from({length:3500},(_,i)=>({id:'e'+i,type:'freedraw',x:i,y:0,width:30,height:20,strokeColor:'#123456',backgroundColor:'transparent',strokeWidth:2,opacity:100,points:[[0,0],[2,3],[30,20]],groupIds:[],locked:false,isDeleted:false,version:1,versionNonce:i}));
const raw=JSON.stringify({elements,files:{f:{dataURL:'data:image/png;base64,'+'A'.repeat(1024*1024),mimeType:'image/png'}},appState:{viewBackgroundColor:'#fff'}});
const key=sceneKey(raw);eq(key,original(raw));const cached={ready:true,key,draft:raw};
const unaltered=Array.from({length:30},()=>(' '+raw).slice(1));
assert.ok(unaltered.every(x=>x===raw));
let oldCalls=0,newCalls=0;const start=performance.now();
for(const event of unaltered){sceneKey(event);oldCalls++;}
const originalMs=performance.now()-start;const start2=performance.now();
for(const event of unaltered){if(!canReuseSceneKey(cached,event)){sceneKey(event);newCalls++;}}
const optimizedMs=performance.now()-start2;
eq(oldCalls,30);eq(newCalls,0);
console.log(JSON.stringify({fixtureElements:elements.length,fixtureBytes:Buffer.byteLength(raw),unchangedEvents:unaltered.length,originalCanonicalisations:oldCalls,newCanonicalisations:newCalls,originalMs:+originalMs.toFixed(2),fastPathMs:+optimizedMs.toFixed(2),note:'Synthetic local Node repeated identical raw scene events only; excludes Excalidraw serialization, rendering, network and save latency.'}));
