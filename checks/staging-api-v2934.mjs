// Node 22+; isolated, disposable, local Laravel database only. No credentials in output.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {setTimeout as sleep} from 'node:timers/promises';

function fixture(raw){
 const url=new URL(raw.baseUrl);
 assert.ok(url.protocol==='http:'&&url.hostname==='127.0.0.1'&&url.port&&url.pathname==='/'&&!url.username&&!url.password&&!url.search&&!url.hash,'Explicit loopback URL and port required');
 assert.ok(Array.isArray(raw.classrooms)&&raw.classrooms.length===10,'Exactly ten fictional classrooms required');
 for(const k of ['lesson','page','tutorEmail','guestToken']) assert.equal(new Set(raw.classrooms.map(c=>c[k])).size,10,'Duplicate fixture '+k);
 for(const c of raw.classrooms){
  assert.ok(Number.isSafeInteger(c.lesson)&&c.lesson>0&&Number.isSafeInteger(c.page)&&c.page>0,'Invalid IDs');
  assert.ok(/^GMTO-QA-[A-Za-z0-9_-]+$/.test(c.title),'QA title required');
  assert.ok(/^qa[+._-][a-z0-9+._-]+@example\.test$/i.test(c.tutorEmail)&&typeof c.tutorPassword==='string'&&c.tutorPassword.length>0,'Use fictional tutor credentials');
  assert.ok(/^[a-f0-9]{64}$/.test(c.guestToken),'Invalid guest fixture token');
 }
 return url.origin;
}
function session(origin){
 const jar=new Map();let csrf='';
 return async(path,body,expected=200)=>{
  assert.ok(path.startsWith('/lb/'),'Invalid route');
  const headers={Accept:'application/json',Cookie:[...jar].map(([k,v])=>k+'='+v).join('; ')};
  if(body!==undefined){headers['Content-Type']='application/json';headers['X-CSRF-TOKEN']=csrf;}
  const r=await fetch(origin+path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body),redirect:'manual',signal:AbortSignal.timeout(15000)});
  for(const cookie of r.headers.getSetCookie()){
   const pair=cookie.split(';')[0],i=pair.indexOf('=');
   if(i>0){if(/;\s*max-age=0(?:;|$)/i.test(cookie)||!pair.slice(i+1))jar.delete(pair.slice(0,i));else jar.set(pair.slice(0,i),pair.slice(i+1));}
  }
  const allowed=Array.isArray(expected)?expected:[expected];
  assert.ok(allowed.includes(r.status),path.split('?')[0]+' returned HTTP '+r.status+'; expected '+allowed.join('/'));
  if(r.status!==200){await r.body?.cancel();return null;}
  const data=await r.json();if(typeof data.csrf==='string')csrf=data.csrf;return data;
 };
}
function qaScene(raw){
 const s=JSON.parse(raw);
 assert.ok(s.type==='excalidraw'&&Array.isArray(s.elements)&&s.files&&Object.keys(s.files).length===0,'Only empty/synthetic QA scenes allowed');
 assert.ok(s.elements.every(e=>typeof e.id==='string'&&e.id.startsWith('gmto-qa-')&&e.type==='rectangle'),'Non-QA content detected; stopping');
 return s;
}
function p95(values){const a=values.slice().sort((a,b)=>a-b);return +a[Math.ceil(a.length*.95)-1].toFixed(2);}
function marker(){return {id:'gmto-qa-'+randomUUID(),type:'rectangle',x:10,y:10,width:50,height:30,angle:0,strokeColor:'#1e1e1e',backgroundColor:'transparent',fillStyle:'solid',strokeWidth:1,strokeStyle:'solid',roughness:0,opacity:100,groupIds:[],frameId:null,index:null,roundness:null,seed:1,version:1,versionNonce:1,isDeleted:false,boundElements:null,updated:Date.now(),link:null,locked:false};}
function contains(page,id){return qaScene(page.scene).elements.some(e=>e.id===id&&!e.isDeleted);}
if(process.argv.includes('--self-test')){
 const classrooms=Array.from({length:10},(_,i)=>({lesson:i+1,page:i+1,title:'GMTO-QA-'+i,tutorEmail:'qa-'+i+'@example.test',tutorPassword:'fixture',guestToken:i.toString(16).repeat(64)}));
 const c={baseUrl:'http://127.0.0.1:8000',classrooms};assert.equal(fixture(c),c.baseUrl);
 for(const baseUrl of ['https://127.0.0.1:8000','http://example.test:8000','http://127.0.0.1:8000/other'])assert.throws(()=>fixture({...c,baseUrl}));
 assert.throws(()=>fixture({...c,classrooms:[...classrooms.slice(0,9),classrooms[0]]}));
 assert.throws(()=>fixture({...c,classrooms:[{...classrooms[0],title:'Real Classroom'},...classrooms.slice(1)]}));
 const s={type:'excalidraw',elements:[],files:{},appState:{}};assert.deepEqual(qaScene(JSON.stringify(s)),s);assert.throws(()=>qaScene(JSON.stringify({...s,elements:[{id:'real',type:'rectangle'}]})));
 assert.equal(p95([1,2,3,4]),4);assert.ok(contains({scene:JSON.stringify({...s,elements:[marker()]})},'never')===false);
 console.log('PASS fixture guard, duplicates, loopback, synthetic scene and percentile self-tests (no Laravel contact)');process.exit(0);
}
assert.ok(process.argv.includes('--confirm-disposable-staging'),'Requires --confirm-disposable-staging. Never use against a live database or a proxy to production.');
const config=JSON.parse(await readFile(process.argv[2],'utf8')),origin=fixture(config);
const write=process.argv.includes('--synthetic-writes');const pairs=[];
try{
 // Pace login below existing throttle:5,1; exclusive QA installation, no other users.
 for(const [i,c] of config.classrooms.entries()){
  const staff=session(origin),guest=session(origin);await staff('/lb/csrf');await staff('/lb/login',{email:c.tutorEmail,password:c.tutorPassword});
  assert.equal((await staff('/lb/me')).role,'tutor','Expected fictional tutor');
  const p=await staff('/lb/lessons/'+c.lesson+'/pages');
  assert.equal(p.lesson.title,c.title);assert.equal(Number(p.lesson.id),c.lesson);assert.ok(p.pages.some(x=>Number(x.id)===c.page));assert.equal(p.can_edit,true);
  qaScene((await staff('/lb/pages/'+c.page)).scene);
  await staff('/lb/organisation/settings',undefined,403);
  await guest('/lb/csrf');const joined=await guest('/lb/guest/join',{token:c.guestToken,name:'GMTO-QA Guest '+(i+1),password:c.guestPassword??'',acknowledged:true});
  assert.equal(Number(joined.lesson_id),c.lesson);
  const g=await guest('/lb/guest/lessons/'+c.lesson+'/pages');assert.equal(g.lesson.title,c.title);assert.ok(g.pages.some(x=>Number(x.id)===c.page));
  pairs.push({c,staff,guest});console.log('Fixture '+(i+1)+' authenticated and scoped');
  if(i!==9)await sleep(13000);
 }
 for(let i=0;i<pairs.length;i++){
  const {staff,guest}=pairs[i],other=pairs[(i+1)%pairs.length].c;
  await guest('/lb/guest/pages/'+other.page,undefined,[403,404]);
  await guest('/lb/guest/lessons/'+other.lesson+'/pages',undefined,[403,404]);
  await staff('/lb/pages/'+other.page,undefined,[403,404]);
 }
 console.log('PASS cross-classroom isolation and non-admin organisation denial');
 // Keep IP-scoped guest read throttles comfortably below 180/min.
 for(const n of [1,5,10]){
  const active=pairs.slice(0,n),times=[];
  for(let round=0;round<2;round++){
   await Promise.all(active.map(async({c,staff,guest})=>{
    const start=performance.now(),p=await staff('/lb/pages/'+c.page),g=await guest('/lb/guest/pages/'+c.page);
    assert.equal(Number(p.revision),Number(g.revision));qaScene(p.scene);qaScene(g.scene);
    assert.equal((await guest('/lb/guest/pages/'+c.page+'?since='+g.revision)).scene,null);
    times.push(performance.now()-start);
   }));
   await sleep(1000);
  }
  if(write)await Promise.all(active.map(async({c,staff,guest})=>{
   const path='/lb/pages/'+c.page,before=await staff(path),scene=qaScene(before.scene),object=marker();scene.elements.push(object);
   const payload={base:Number(before.revision),operation:randomUUID(),scene:JSON.stringify(scene),strict_base:true};
   const saved=await staff(path,payload);assert.equal(Number(saved.revision),Number(before.revision)+1);assert.ok(contains(saved,object.id));
   const replay=await staff(path,payload);assert.equal(Number(replay.revision),Number(saved.revision));assert.ok(contains(replay,object.id));
   const seen=await guest('/lb/guest/pages/'+c.page);assert.ok(contains(seen,object.id));assert.equal(Number(seen.revision),Number(saved.revision));
   if(seen.can_edit===false)await guest('/lb/guest/pages/'+c.page,{...payload,base:Number(seen.revision),operation:randomUUID(),scene:seen.scene},403);
   // Stale strict-base update must fail without overwriting the acknowledged marker.
   await staff(path,{...payload,operation:randomUUID()},409);
   assert.ok(contains(await staff(path),object.id));
  }));
  console.log(JSON.stringify({classrooms:n,sessions:n*2,readTriples:times.length,p95ReadTripleMs:p95(times),syntheticWrites:write?n:0}));
 }
 console.log('PASS API acceptance. Synthetic marks, if enabled, remain on disposable QA pages.');
}finally{
 for(const {guest,staff} of pairs){await guest('/lb/guest/leave',{}).catch(()=>{});await staff('/lb/logout',{}).catch(()=>{});}
}
