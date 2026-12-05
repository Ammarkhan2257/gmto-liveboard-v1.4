import test from 'node:test';
import assert from 'node:assert/strict';
import {validateHistory,validateRevisionPreview,revisionFingerprint,restoreAllowed,createRestoreRequest} from '../FRONTEND/src/revisionHistoryV2936.ts';
const scene=JSON.stringify({type:'excalidraw',version:2,elements:[],appState:{viewBackgroundColor:'#fff'},files:{}});
const fingerprint=await revisionFingerprint(scene);
const entry=(revision,restored_from=null)=>({revision,restored_from,actor:'Tutor',created_at:'2026-12-04T12:00:00Z'});
const history={page_id:10,current_revision:5,can_restore:true,retention:21,revisions:[entry(5,2),entry(4),entry(3)]};
const preview={page_id:10,revision:3,current_revision:5,scene,fingerprint,can_restore:true};
test('history accepted',()=>assert.deepEqual(validateHistory(history,10),history));
for(const [name,change] of Object.entries({crossPage:{page_id:11},wrongRetention:{retention:22},badOrder:{revisions:[entry(5),entry(5)]},missingCurrent:{revisions:[entry(4)]},badProvenance:{revisions:[entry(5,5)]},oversized:{revisions:Array.from({length:22},(_,i)=>entry(25-i)),current_revision:25}}))
 test('reject history '+name,()=>assert.throws(()=>validateHistory({...history,...change},10)));
test('verified preview',async()=>assert.deepEqual(await validateRevisionPreview(preview,10,3),preview));
for(const [name,change] of Object.entries({page:{page_id:11},revision:{revision:4},future:{current_revision:2},tampered:{scene:scene+' '},badHash:{fingerprint:'0'.repeat(64)},invalidScene:{scene:'{}'}}))
 test('reject preview '+name,async()=>assert.rejects(validateRevisionPreview({...preview,...change},10,3)));
test('restore permits clean exact revision only',()=>{assert.equal(restoreAllowed(preview,10,5,true),true);for(const args of [[preview,11,5,true],[preview,10,6,true],[preview,10,5,false],[null,10,5,true],[{...preview,can_restore:false},10,5,true],[{...preview,revision:5},10,5,true]])assert.equal(restoreAllowed(...args),false)});
test('restore request carries expected version and fingerprint',()=>{const operation=crypto.randomUUID();assert.deepEqual(createRestoreRequest(preview,operation),{revision:3,expected:5,fingerprint,operation,confirmed:true});assert.throws(()=>createRestoreRequest(preview,'bad'));});
