// Isolated tests of actual source; no browser or installed Laravel server.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const root=path.join(__dirname,'../FRONTEND/src');const cache={};
function load(name){if(cache[name])return cache[name];const file=path.join(root,name+'.ts');const m={exports:{}};new Function('require','module','exports',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(p=>load(p.replace(/^\.\//,'')),m,m.exports);return cache[name]=m.exports;}
const api=load('onlineApi'), h=load('draftRecoveryV2931');
const scene=(n)=>JSON.stringify({type:'excalidraw',version:2,elements:n?[{id:'element-'+n,type:'rectangle'}]:[],appState:{viewBackgroundColor:'#ffffff'},files:{}});
const base=scene(0),draft=scene(1),other=scene(2),scope={origin:'https://example.test',account:1,board:2,page:3};
let n=0;const eq=(a,b)=>{assert.equal(a,b);n++},deep=(a,b)=>{assert.deepEqual(a,b);n++},throws=(fn,rx)=>{assert.throws(fn,rx);n++},reject=async(fn,rx)=>{await assert.rejects(fn,rx);n++};
const fileText=(x)=>JSON.stringify(x);
(async()=>{
 const raw=await h.buildRecovery(scope,7,base,draft);const file=h.parseRecovery(raw,scope);eq(file.base,7);eq(file.scene,draft);eq(file.baseHash,await h.fingerprint(base));eq(file.scope.page,3);eq(file.format,'gmto-recovery');eq(file.version,1);eq(file.operation.length,36);eq(h.recoveryRequest(file).strict_base,true);deep(h.recoveryRequest(file),h.recoveryRequest(h.parseRecovery(raw,scope)));eq(await h.recoveryDecision(file,{id:3,revision:7,scene:base,can_edit:true}),'restore');eq(await h.recoveryDecision(file,{id:3,revision:8,scene:draft,can_edit:true}),'already-saved');
 for(const [k,v] of [['origin','https://wrong.test'],['account',8],['board',8],['page',8]])throws(()=>h.parseRecovery(raw,{...scope,[k]:v}),/different/);
 for(const [k,v] of [['version',2],['base',-1],['base',1.5],['baseHash','x'],['operation','bad'],['scene','{}'],['createdAt','bad'],['format','other']])throws(()=>h.parseRecovery(fileText({...file,[k]:v}),scope),/Invalid/);
 throws(()=>h.parseRecovery('{',scope),/Invalid/);throws(()=>h.parseRecovery(' '.repeat(h.MAX_RECOVERY_BYTES+1),scope),/large/);await reject(()=>h.buildRecovery(scope,7,base,'x'.repeat(h.MAX_SCENE_BYTES+1)),/oversized/);await reject(()=>h.buildRecovery({...scope,account:0},7,base,draft),/Invalid/);
 for(const curr of [{id:4,revision:7,scene:base,can_edit:true},{id:3,revision:7,scene:base,can_edit:false},{id:3,revision:-1,scene:base,can_edit:true},{id:3,revision:7,scene:null,can_edit:true}])await reject(()=>h.recoveryDecision(file,curr),/unavailable/);
 await reject(()=>h.recoveryDecision(file,{id:3,revision:8,scene:other,can_edit:true}),/changed/);await reject(()=>h.recoveryDecision(file,{id:3,revision:7,scene:other,can_edit:true}),/changed/);eq((await h.fingerprint(base)).length,64);eq(api.sceneKey(draft),api.sceneKey(JSON.stringify({...JSON.parse(draft),appState:{viewBackgroundColor:'#ffffff',zoom:2}})));
 for(const d of [{id:4,revision:7,scene:base,can_edit:true},{id:3,revision:6,scene:base,can_edit:true},{id:3,revision:7,scene:null,can_edit:true},{id:3,revision:8,scene:null,can_edit:true},{id:3,revision:7,scene:'{}',can_edit:true},{id:3,revision:7,scene:base,can_edit:1}])throws(()=>h.validatePageReply(d,3,7),/Invalid or stale/);
 throws(()=>h.validatePageReply({id:3,revision:8,scene:null,can_edit:true},3,7,7),/Invalid or stale/);
 eq(h.validatePageReply({id:3,revision:7,scene:null,can_edit:true},3,7,7),undefined);eq(h.validatePageReply({id:3,revision:8,scene:draft,can_edit:true},3,7),undefined);
 console.log(`${n}/${n} recovery-file and page-response assertions passed`);
})().catch(e=>{console.error(e);process.exitCode=1});
