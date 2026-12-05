// Actual transpiled helper and presence hook; simulated React, API, timers and browser lifecycle.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const src=path.join(__dirname,'../FRONTEND/src');let n=0;const eq=(a,b)=>{assert.equal(a,b);n++};const throws=(f,re)=>{assert.throws(f,re);n++};
const compile=(s)=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const read=(name)=>fs.readFileSync(path.join(src,name+'.ts'),'utf8');
function load(source,imports,globals={}){const m={exports:{}};new Function('require','module','exports',...Object.keys(globals),compile(source))(name=>{if(!(name in imports))throw Error('Unexpected import '+name);return imports[name]},m,m.exports,...Object.values(globals));return m.exports;}
const canvasBase=process.argv[2];if(!canvasBase)throw Error('Pass installed/reconstructed infiniteCanvas.ts path');const inf=load(fs.readFileSync(canvasBase,'utf8'),{});const helper=load(read('classroomPerformanceV2932'),{'./infiniteCanvas':inf});const boardPresence=load(fs.readFileSync(path.join(path.dirname(canvasBase),'boardPresence.ts'),'utf8'),{});
const scene={type:'excalidraw',version:2,elements:[],files:{},appState:{viewBackgroundColor:'#ffffff'}};
const base=JSON.stringify(scene);const budget=helper.remainingPdfImageChars(base);
eq(budget,inf.CANVAS_LIMITS.requestBytes-new TextEncoder().encode(JSON.stringify({base:2147483647,operation:'00000000-0000-4000-8000-000000000000',scene:base})).length);
eq(helper.remainingPdfImageChars(JSON.stringify(scene,null,2)),budget);eq(helper.remainingPdfImageChars(JSON.stringify({...scene,files:{a:'a'.repeat(1000)}}))<budget,true);eq(helper.remainingPdfImageChars(JSON.stringify({...scene,files:{a:'a'.repeat(9*1024*1024)}})),0);throws(()=>helper.remainingPdfImageChars('{}'),/Invalid/);
for(const [a,b] of [[1,26],[2,26],[3,26],[4,30],[100,158]])eq(helper.pngDataUrlLength(a),b);
for(const x of [0,-1,1.5,Infinity,NaN])throws(()=>helper.pngDataUrlLength(x),/invalid/);
helper.assertPdfImageBudget(100,100);n++;throws(()=>helper.assertPdfImageBudget(101,100),/budget/);throws(()=>helper.assertPdfImageBudget(0,100),/budget/);throws(()=>helper.assertPdfImageBudget(1,Infinity),/budget/);
eq(helper.presenceDelay(false,false),5000);eq(helper.presenceDelay(true,false),8000);eq(helper.presenceDelay(true,true),15000);
const own={id:2,name:'Tutor',role:'tutor',can_edit:true},other={id:3,name:'Guest',role:'student',can_edit:false,guest:true,board_role:'reader'};
eq(helper.presenceKey([own]),helper.presenceKey([{...own}]));eq(helper.presenceKey([own])===helper.presenceKey([{...own,can_edit:false}]),false);
const events=()=>({listeners:new Map(),addEventListener(k,f){this.listeners.set(k,f)},removeEventListener(k,f){if(this.listeners.get(k)===f)this.listeners.delete(k)},fire(k){this.listeners.get(k)?.()}});
const window=events(),document=Object.assign(events(),{visibilityState:'visible'}),navigator={onLine:true};let teardown,seq=0,requests=[],reply=[own],fail=null,hold=false,states=[],writes=[0,0,0],timers=new Map();
const setTimeout=(f,ms)=>{const id=++seq;timers.set(id,{f,ms});return id},clearTimeout=id=>timers.delete(id);
const runTimer=ms=>{const pair=[...timers].find(([,t])=>t.ms===ms);assert.ok(pair,`No timer ${ms}`);timers.delete(pair[0]);pair[1].f()};
class ApiError extends Error{constructor(status){super('denied');this.status=status;}}
const api=async(path,body,opt)=>{requests.push({path,body,signal:opt.signal});if(hold)return new Promise((_,reject)=>opt.signal.addEventListener('abort',()=>reject(Error('abort')),{once:true}));if(fail)throw fail;return {participants:reply}};
const react={useRef:current=>({current}),useState:v=>{const i=states.length;states.push(v);return [v,x=>{const next=typeof x==='function'?x(states[i]):x;if(next!==states[i])writes[i]++;states[i]=next}]},useEffect:f=>{teardown=f()}};
const hook=load(read('useBoardPresence'),{'react':react,'./onlineApi':{api,ApiError},'./boardPresence':boardPresence,'./classroomPerformanceV2932':helper},{window,document,navigator,setTimeout,clearTimeout});
const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve()};
(async()=>{
 hook.useBoardPresence(7,2,()=>undefined);await flush();eq(requests[0].path,'/lessons/7/presence');eq(states[1],true);eq(states[0].length,1);const writes0=writes[0];runTimer(5000);await flush();eq(writes[0],writes0);eq(requests.length,2);
 reply=[own,other];runTimer(5000);await flush();eq(states[0].length,2);eq(states[2][0].kind,'join');eq(states[2][0].name,'Guest');document.visibilityState='hidden';runTimer(5000);await flush();eq([...timers.values()].some(t=>t.ms===8000),true);document.visibilityState='visible';document.fire('visibilitychange');await flush();eq([...timers.values()].some(t=>t.ms===5000),true);
 hold=true;runTimer(5000);eq([...timers.values()].some(t=>t.ms===10000),true);const r=requests.at(-1);runTimer(10000);await flush();eq(r.signal.aborted,true);eq(states[1],false);eq(states[0].length,0);eq(states[2].length,0);hold=false;runTimer(5000);await flush();eq(states[1],true);eq(states[2].length,0);
 hold=true;runTimer(5000);const offlineRequest=requests.at(-1);navigator.onLine=false;window.fire('offline');await flush();eq(offlineRequest.signal.aborted,true);eq(timers.size,0);eq(states[1],false);const before=requests.length;document.fire('visibilitychange');await flush();eq(requests.length,before);hold=false;navigator.onLine=true;window.fire('online');await flush();eq(requests.length,before+1);eq(states[1],true);
 fail=new ApiError(403);runTimer(5000);await flush();eq(states[1],false);eq([...timers.values()].some(t=>t.ms===15000),true);const deniedCount=requests.length;document.fire('visibilitychange');await flush();eq(requests.length,deniedCount);fail=null;runTimer(15000);await flush();eq(states[1],true);
 hold=true;runTimer(5000);const final=requests.at(-1);teardown();await flush();eq(final.signal.aborted,true);eq(timers.size,0);eq(window.listeners.size,0);eq(document.listeners.size,0);
 console.log(`${n}/${n} isolated PDF budget and presence lifecycle assertions passed`);
})().catch(e=>{console.error(e);process.exitCode=1});
