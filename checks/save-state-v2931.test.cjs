// Extract the real Classroom function declarations; test their behavior with fake API and state.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const root=path.join(__dirname,'../FRONTEND/src');
const sf=ts.createSourceFile('OnlineApp.tsx',fs.readFileSync(path.join(root,'OnlineApp.tsx'),'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const classroom=sf.statements.find(x=>ts.isFunctionDeclaration(x)&&x.name?.text==='Classroom');
const names=['save','recoveryScope','restoreRecovery','openPage'];
const fn=names.map(n=>classroom.body.statements.find(x=>ts.isFunctionDeclaration(x)&&x.name?.text===n).getText(sf)).join('\n');
const code=ts.transpileModule(fn,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
const cache={};function load(name){if(cache[name])return cache[name];const m={exports:{}};const file=path.join(root,name+'.ts');new Function('require','module','exports',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(p=>load(p.replace(/^\.\//,'')),m,m.exports);return cache[name]=m.exports;}
const {ApiError,sceneKey}=load('onlineApi'),h=load('draftRecoveryV2931');
const guardSource=process.argv[2];if(!guardSource)throw Error('Pass actual base saveGuards.ts path');
const guard={exports:{}};new Function('require','module','exports',ts.transpileModule(fs.readFileSync(guardSource,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(()=>({sceneKey}),guard,guard.exports);
const scene=n=>JSON.stringify({type:'excalidraw',version:2,elements:n?[{id:'e'+n}]:[],appState:{viewBackgroundColor:'#ffffff'},files:{}});
const base=scene(0),draft=scene(1),other=scene(2),newer=scene(3);
let n=0;const eq=(a,b)=>{assert.equal(a,b);n++},deep=(a,b)=>{assert.deepEqual(a,b);n++},reject=async(f,rx)=>{await assert.rejects(f,rx);n++};
function fixture(){const s={page:3,rev:7,baseScene:base,draft,dirty:true,blocked:false,busy:false,down:false,editing:false,ready:true,canEdit:true};const f={s,retry:{current:null},reqs:[],status:'',installs:[],failed:0,ok:0,confirm:true,handler:null,alive:{current:true},manager:true,navigator:{onLine:true},user:{id:1,guest:false},lesson:{id:2},moderation:{following:false}};
const env={state:{current:s},retry:f.retry,alive:f.alive,manager:f.manager,navigator:f.navigator,user:f.user,lesson:f.lesson,moderation:f.moderation,location:{origin:'https://example.test'},importPending:{current:false},pendingImages:{current:[]},roleRef:{current:'editor'},setBusy:()=>{},setDirty:()=>{},setBlocked:()=>{},setStatus:v=>f.status=v,setMessage:v=>f.message=v,setPage:()=>{},setBoardUrl:()=>{},pageRequest:async(p,b)=>{f.reqs.push({p,b});return f.handler(p,b)},syncSucceeded:()=>f.ok++,syncFailed:()=>f.failed++,hint:()=>{},refreshPages:async()=>{},install:data=>{f.installs.push(data);s.rev=data.revision;s.baseScene=data.scene;s.draft=data.scene;s.dirty=false;},confirm:()=>f.confirm,err:e=>e.message,ApiError,...guard.exports,...h};
Object.assign(f,new Function(...Object.keys(env),code+'\nreturn {save,restoreRecovery,openPage};')(...Object.values(env)));return f;}
(async()=>{
 let f=fixture();f.handler=async()=>({revision:8,scene:draft});await f.save();eq(f.s.rev,8);eq(f.s.baseScene,draft);eq(f.s.dirty,false);eq(f.retry.current,null);
 f=fixture();f.handler=async()=>{f.s.draft=newer;return {revision:8,scene:other}};await f.save();eq(f.s.rev,7);eq(f.s.baseScene,base);eq(f.s.draft,newer);eq(f.s.blocked,true);eq(f.s.dirty,true);eq(f.installs.length,0);
 f=fixture();f.handler=async()=>{f.s.canEdit=false;f.s.blocked=true;return {revision:8,scene:other}};await f.save();eq(f.s.rev,7);eq(f.s.baseScene,base);eq(f.s.draft,draft);eq(f.s.blocked,true);eq(f.installs.length,0);
 f=fixture();f.handler=async()=>{throw Error('timeout')};await f.save();const op=f.retry.current;eq(f.s.dirty,true);eq(f.s.rev,7);eq(f.failed,1);f.handler=async()=>({revision:8,scene:draft});await f.save();deep(f.reqs[0].b,f.reqs[1].b);eq(f.reqs[1].b.operation,op.operation);eq(f.s.dirty,false);
 f=fixture();f.handler=async()=>{f.s.draft=newer;return {revision:8,scene:draft}};await f.save();eq(f.s.rev,8);eq(f.s.baseScene,draft);eq(f.s.dirty,true);eq(f.s.draft,newer);eq(f.retry.current,null);
 f=fixture();f.handler=async()=>{throw new ApiError(409,'stale')};await f.save();eq(f.s.blocked,true);eq(f.s.rev,7);eq(f.s.draft,draft);eq(f.s.dirty,true);
 const raw=await h.buildRecovery({origin:'https://example.test',account:1,board:2,page:3},7,base,draft);const clean=()=>{const f=fixture();f.s.dirty=false;f.s.draft=base;return f};
 f=clean();f.handler=async(p,b)=>b?{revision:8,scene:draft}:{id:3,revision:7,scene:base,can_edit:true};await f.restoreRecovery(raw);eq(f.reqs.length,2);eq(f.reqs[1].b.strict_base,true);eq(f.reqs[1].b.operation,JSON.parse(raw).operation);eq(f.installs.length,1);eq(f.s.draft,draft);
 f=clean();f.handler=async()=>({id:3,revision:8,scene:other,can_edit:true});await reject(()=>f.restoreRecovery(raw),/changed/);eq(f.reqs.length,1);eq(f.installs.length,0);
 f=clean();f.handler=async()=>({id:3,revision:8,scene:draft,can_edit:true});eq(await f.restoreRecovery(raw),'The server already contains this draft. No recovery write was made.');eq(f.reqs.length,1);
 f=clean();f.confirm=false;f.handler=async()=>({id:3,revision:7,scene:base,can_edit:true});eq(await f.restoreRecovery(raw),'Recovery cancelled. No write was made.');eq(f.reqs.length,1);
 f=clean();f.handler=async(p,b)=>{if(b)throw Error('timeout');return {id:3,revision:7,scene:base,can_edit:true}};await reject(()=>f.restoreRecovery(raw),/not confirmed/);eq(f.installs.length,0);eq(f.s.busy,false);
 f=clean();f.handler=async(p,b)=>{if(b){f.s.draft=newer;f.s.dirty=true;return {revision:8,scene:draft}}return {id:3,revision:7,scene:base,can_edit:true}};await f.restoreRecovery(raw);eq(f.s.blocked,true);eq(f.s.draft,newer);eq(f.installs.length,0);
 f=fixture();await reject(()=>f.restoreRecovery(raw),/clean/);eq(f.reqs.length,0);
 f=clean();f.handler=async()=>({id:4,revision:1,scene:other,can_edit:true});await f.openPage({id:4,revision:1,title:'Other'});eq(f.installs.length,1);eq(f.s.draft,other);
 f=clean();f.handler=async()=>({id:5,revision:1,scene:other,can_edit:true});await f.openPage({id:4,revision:1,title:'Other'});eq(f.installs.length,0);eq(f.s.draft,base);eq(f.s.busy,false);
 f=clean();f.handler=async()=>{f.s.draft=newer;f.s.dirty=true;return {id:4,revision:1,scene:other,can_edit:true}};await f.openPage({id:4,revision:1,title:'Other'});eq(f.installs.length,0);eq(f.s.draft,newer);eq(f.s.dirty,true);
 f=fixture();f.s.blocked=true;f.handler=async()=>{f.s.draft=newer;return {id:3,revision:8,scene:other,can_edit:true}};await f.openPage({id:3,revision:8,title:'Current'},true);eq(f.installs.length,0);eq(f.s.draft,newer);
 console.log(`${n}/${n} isolated actual save/restore/open state assertions passed`);
})().catch(e=>{console.error(e);process.exitCode=1});
