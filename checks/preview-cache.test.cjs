const fs=require('fs'),ts=require('typescript'),assert=require('node:assert/strict');
const m={exports:{}};new Function('module','exports',ts.transpileModule(fs.readFileSync(process.argv[2],'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(m,m.exports);
const {PreviewCache,previewPath,confirmedReuse,validVersion}=m.exports;
let n=0;function eq(a,b){assert.equal(a,b);n++}
const e=(page_id=1,revision=0,size=2)=>({page_id,revision,blob:new Blob(['x'.repeat(size)]),background:'#ffffff'});
const r={viewer_id:7,page_id:1,revision:0,unchanged:true,scene:null};
eq(previewPath(10,7),'/lessons/10/preview?viewer=7');eq(previewPath(10,7,e()),'/lessons/10/preview?viewer=7&page_id=1&revision=0');eq(confirmedReuse(r,e(),7),true);
for(const x of [{viewer_id:8},{viewer_id:undefined},{page_id:2},{revision:1},{unchanged:false},{scene:'{}'}])eq(confirmedReuse({...r,...x},e(),7),false);
eq(confirmedReuse(r,undefined,7),false);for(const x of [null,{},e(0),e(1,-1),e(1,0.2),{page_id:'1',revision:0}])eq(validVersion(x),false);
const c=new PreviewCache(2,5);c.put(1,e());c.put(2,e());eq(c.get(1).page_id,1);c.put(3,e());eq(c.get(2),undefined);eq(!!c.get(1),true);c.put(4,e(1,0,5));eq(c.get(1),undefined);eq(c.get(3),undefined);eq(c.get(4).blob.size,5);c.put(5,e(1,0,6));eq(c.get(5),undefined);c.delete(4);eq(c.get(4),undefined);c.put(6,{...e(),blob:null});eq(c.get(6).blob,null);c.clear();eq(c.get(6),undefined);eq(new PreviewCache().get(1),undefined);
(async()=>{const order=[];const q=new PreviewCache();const a=q.enqueue(async()=>{order.push(1);await new Promise(r=>setTimeout(r,10));order.push(2);throw Error('test');});const b=q.enqueue(async()=>{order.push(3)});await a.catch(()=>{});await b;eq(order.join(','),'1,2,3');console.log(`${n}/${n} preview cache assertions passed`);})().catch(e=>{console.error(e);process.exitCode=1});
