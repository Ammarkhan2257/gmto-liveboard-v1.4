// Real TCP/HTTP/WebSocket integration against the actual Node hint server.
// Auth API is a deliberately isolated in-memory fixture, not Laravel/DB.
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {setTimeout as sleep} from 'node:timers/promises';

const root=resolve(process.argv[2]||fileURLToPath(new URL('../REALTIME',import.meta.url)));
const req=createRequire(join(root,'package.json'));
const wsModule=await import(pathToFileURL(req.resolve('ws')).href);
const WebSocket=wsModule.WebSocket??wsModule.default;
const secret=randomBytes(32).toString('hex'),origin='http://127.0.0.1:5173';
const tickets=new Map(),revoked=new Set(),sockets=new Set(),results=[];
let admitted=0,checks=0,denials=0,n=0,child,server,port;
const key=g=>[g.kind,g.actor,g.lesson,g.version].join(':');
const grant=(lesson,actor,kind='registered')=>({kind,actor:String(actor),lesson:String(lesson),version:kind==='guest'?null:'1'});
function issue(g){const t=randomBytes(32).toString('hex');tickets.set(t,g);return t;}
function pass(name){n++;console.log('PASS '+name);}
function pctl(values,p){const a=values.slice().sort((a,b)=>a-b);return Math.round(a[Math.max(0,Math.ceil(a.length*p)-1)]*100)/100;}
const send=(res,status,data)=>{res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(data));};
server=createServer(async(req,res)=>{
 try{
  if(req.method!=='POST'||req.headers['x-liveboard-key']!==secret)return send(res,403,{});
  let raw='';for await(const chunk of req){raw+=chunk; if(raw.length>4096)return send(res,413,{});}
  const b=JSON.parse(raw);
  if(req.url==='/api/liveboard/board-admit'){
   const g=tickets.get(b.ticket);tickets.delete(b.ticket);
   if(!g||revoked.has(key(g))){denials++;return send(res,403,{});}
   admitted++;return send(res,200,g);
  }
  if(req.url==='/api/liveboard/board-check'){
   checks++;if(revoked.has(key(b))){denials++;return send(res,403,{});}
   return send(res,200,{ok:true});
  }return send(res,404,{});
 }catch{return send(res,400,{});}
});
function listen(s){return new Promise((resolve,reject)=>{s.once('error',reject);s.listen(0,'127.0.0.1',()=>resolve(s.address().port));});}
async function freePort(){const s=createServer();const p=await listen(s);await new Promise(r=>s.close(r));return p;}
async function until(fn,ms=5000){const deadline=performance.now()+ms;while(!fn()){if(performance.now()>deadline)throw Error('Timed out waiting for expected state');await sleep(5);}}
function open(ticket,{site=origin,path='/live',message}={}){
 const sock=new WebSocket('ws://127.0.0.1:'+port+path,{origin:site,handshakeTimeout:3000,perMessageDeflate:false});
 const c={sock,frames:[],closed:false,code:null};sockets.add(c);
 sock.on('message',(b,binary)=>{assert.equal(binary,false);const v=JSON.parse(b.toString());assert.ok(['ready','changed'].includes(v.type));assert.deepEqual(Object.keys(v),['type']);c.frames.push({type:v.type,time:performance.now()});});
 sock.on('open',()=>{sock.send(JSON.stringify(message??{type:'admit',ticket}));});
 sock.on('error',()=>{});sock.on('close',code=>{c.closed=true;c.code=code;});
 return c;
}
async function ready(c){await until(()=>c.frames.some(f=>f.type==='ready')||c.closed);assert.equal(c.closed,false);return c;}
function change(c){c.sock.send(JSON.stringify({type:'changed'}));}
function count(c){return c.frames.filter(x=>x.type==='changed').length;}
async function close(c){if(!c.closed){c.sock.close();await until(()=>c.closed,3000);}sockets.delete(c);}
async function rejected(c,name){await until(()=>c.closed,6000);assert.equal(c.frames.length,0);pass(name);sockets.delete(c);}
try{
 const apiPort=await listen(server);port=await freePort();
 child=spawn(process.execPath,[join(root,'server.mjs')],{env:{...process.env,PORT:String(port),LB_BIND:'127.0.0.1',LB_ORIGIN:origin,LB_API:'http://127.0.0.1:'+apiPort,LIVEBOARD_REALTIME_KEY:secret,LB_OPERATIONAL_METRICS:'1',LB_OPERATIONAL_METRICS_INTERVAL_SECONDS:'10'},stdio:['ignore','pipe','pipe']});
 let logs='';child.stdout.on('data',b=>logs+=b);child.stderr.on('data',b=>logs+=b);
 await until(()=>logs.includes('ready')||child.exitCode!==null);assert.equal(child.exitCode,null);
 const health=await fetch('http://127.0.0.1:'+port+'/health');assert.equal(health.status,200);assert.deepEqual(await health.json(),{ok:true});pass('real server health');
 await rejected(open(issue(grant(1,1)),{site:'http://127.0.0.1:9999'}),'wrong origin rejected');
 await rejected(open(issue(grant(1,1)),{path:'/wrong'}),'wrong path rejected');
 await rejected(open('0'.repeat(64)),'unknown ticket rejected');
 await rejected(open('bad'),'malformed ticket rejected');
 await rejected(open('',{message:{type:'changed'}}),'unadmitted sender rejected');
 const t=issue(grant(1,1)),a=await ready(open(t));await rejected(open(t),'single-use ticket replay rejected by fixture');
 await close(a);
 for(const size of [1,5,10]){
  const start=performance.now(), beforeA=admitted,beforeC=checks,peers=[];
  for(let i=0;i<size;i++){
   // Consecutive lesson IDs simulate distinct lessons even if a project ID is shared.
   const lesson=1000+size*10+i;
   peers.push([open(issue(grant(lesson,lesson*2))),open(issue(grant(lesson,lesson*2+1,'guest')))]);
  }
  await Promise.all(peers.flat().map(ready));const admissionMs=performance.now()-start;
  await sleep(420);const lat=[];
  for(let round=0;round<5;round++){
   const s=peers.map(pair=>pair[round%2]),r=peers.map(pair=>pair[1-round%2]);
   const before=peers.flat().map(count);
   const sent=performance.now();s.forEach(change);
   await until(()=>r.every((c,i)=>count(c)===before[2*i+1-round%2]+1),3000);
   for(let i=0;i<r.length;i++)lat.push(r[i].frames.filter(f=>f.type==='changed').at(-1).time-sent);
   await sleep(420);
   for(let i=0;i<peers.length;i++){
    assert.equal(count(s[i]),before[2*i+round%2],'sender echo or cross-lesson hint');
    assert.equal(count(r[i]),before[2*i+1-round%2]+1,'missing/extra/cross-lesson hint');
   }
  }
  // Ensure existing sockets have crossed at least one periodic check.
  assert.ok(checks-beforeC>=size*2);
  const metrics={classrooms:size,connections:size*2,hints:lat.length,admissionBatchMs:+admissionMs.toFixed(2),hintP50Ms:pctl(lat,.5),hintP95Ms:pctl(lat,.95),hintMaxMs:pctl(lat,1),apiAdmissions:admitted-beforeA,apiChecks:checks-beforeC};
  results.push(metrics);pass(size+' classroom pairs, bidirectional hints, no cross-lesson delivery or echo');
  await Promise.all(peers.flat().map(close));
 }
 const x=grant(5555,55,'guest'),y=grant(5555,56);
 const r=await ready(open(issue(x))),s=await ready(open(issue(y)));
 const at=performance.now();revoked.add(key(x));await until(()=>r.closed,5500);
 assert.equal(r.code,1008);assert.ok(performance.now()-at<5500);const revokedMs=+(performance.now()-at).toFixed(2);
 assert.equal(s.closed,false);pass('revoked guest socket closed; registered peer unaffected');
 await rejected(open(issue(x)),'revoked guest cannot reconnect');
 await sleep(400);const old=count(s);change(s);await sleep(150);assert.equal(count(s),old);pass('remaining peer does not echo');
 const malformed=await ready(open(issue(grant(5556,57))));malformed.sock.send('invalid json');await until(()=>malformed.closed);assert.equal(malformed.code,1008);pass('malformed JSON ends authorized connection');
 const badType=await ready(open(issue(grant(5557,58))));badType.sock.send(JSON.stringify({type:'scene',data:'fictional'}));await until(()=>badType.closed);assert.equal(badType.code,1008);pass('scene payload type rejected');
 await close(s);
 // Wait for a completed window after all the synthetic peers have disconnected.
 const readMetrics=()=>logs.split('\n').filter(l=>l.startsWith('{"type":"gmto_liveboard_realtime_v1"')).map(l=>JSON.parse(l));
 const prior=readMetrics().length;
 await until(()=>readMetrics().length>prior,12000);
 const windows=readMetrics();const last=windows.at(-1);
 assert.equal(last.active_connections,0);assert.equal(last.admitted_connections,0);
 const sum=k=>windows.reduce((n,w)=>n+w.counters[k],0);
 assert.equal(sum('hint_accepted'),81);assert.equal(sum('hint_sent'),80);
 assert.ok(sum('upgrade_rejected')>=2);assert.ok(sum('admission_rejected')>=4);assert.ok(sum('lease_rejected')>=3);
 assert.ok(sum('api_ok')>0);assert.ok(sum('api_denied')>0);
 assert.equal(logs.includes(secret),false);assert.equal(logs.includes('fictional'),false);
 for(const w of windows)assert.deepEqual(Object.keys(w).sort(),['active_connections','admitted_connections','api_latency_bucket_counts','api_latency_bucket_upper_ms','counters','type','window_ms'].sort());
 pass('operational metrics: exact hint totals, final zero gauges, rejection counters and fixed schema');
 console.log(JSON.stringify({metricWindows:windows.length,hintAccepted:sum('hint_accepted'),hintQueued:sum('hint_sent'),admissions:sum('admitted'),lastActive:last.active_connections,lastAdmitted:last.admitted_connections}));
 console.log(JSON.stringify({testLayer:'real Node/TCP websocket + synthetic HTTP authorization fixture',passed:n,results,guestRevocationMs:revokedMs,fixtureAdmissions:admitted,fixtureChecks:checks,fixtureDenials:denials},null,2));
}finally{
 for(const c of sockets)try{c.sock.terminate();}catch{}
 if(child&&child.exitCode===null){child.kill();await new Promise(r=>child.once('exit',r));}
 server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
}
