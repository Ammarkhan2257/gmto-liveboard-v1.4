"""Prove the approved v2.9.37 UI source is unchanged, except internal performance guards."""
from pathlib import Path
import hashlib,sys
old=Path(sys.argv[1]);new=Path(__file__).resolve().parents[1]
def source(root):
 return {p.relative_to(root).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for top in ['FRONTEND','BACKEND','REALTIME'] for p in (root/top).rglob('*') if p.is_file()}
a,b=source(old),source(new)
assert a.keys()-b.keys()==set()
assert b.keys()-a.keys()=={'FRONTEND/src/classroomPerformanceV2938.ts'}
assert {n for n in a if a[n]!=b[n]}=={'FRONTEND/src/OnlineApp.tsx'}
print('PASS',len(a)-1,'previous source files unchanged; one modified, one added, none removed')
file='FRONTEND/src/OnlineApp.tsx'
before=(old/file).read_text();after=(new/file).read_text()
# The only allowable edits are listed explicitly. Prove everything else (including all JSX and copy) is equal.
changes=[
("import {restoredImagesPresent,unchangedImportBase,canReuseSceneKey} from './classroomPerformanceV2938';\n",""),
("const peers=useMemo(()=>peerViews(presence.participants,user.id,page?.id??0),[presence.participants,user.id,page?.id]);","const peers=peerViews(presence.participants,user.id,page?.id??0);"),
("if(canReuseSceneKey(s,raw))return;const key=sceneKey(raw);","const key=sceneKey(raw);"),
("if(!restoredImagesPresent(parsed,pendingImages.current))","if(!pendingImages.current.every(id=>parsed.elements.some((e:{id:string;type:string;isDeleted?:boolean;fileId?:string})=>e.id===id&&e.type==='image'&&!e.isDeleted&&!!e.fileId&&!!parsed.files[e.fileId])))"),
("if(current.revision!==rev||!current.can_edit||!unchangedImportBase(s,{page:id,rev,draft:base,baseScene}))throw Error('Board changed during import. Reopen and try again.');","if(current.revision!==rev||!current.can_edit||!s.canEdit)throw Error('Board changed during import. Reopen and try again.');")
]
for new_line,old_line in changes:
 assert after.count(new_line)==1,new_line
 after=after.replace(new_line,old_line)
assert after==before
print('PASS OnlineApp JSX, text, labels, menu and event bindings byte-identical after reversing exactly five internal edits')
for f in ['WhiteboardControls.tsx','DashboardIcon.tsx','GmtoIcon.tsx','gmtoIconPathsV2937.ts','ClassroomDock.tsx','BoardPeople.tsx','documents.ts','continuousDocuments.ts','onlineApi.ts','RevisionHistoryDialog.ts']:
 assert a['FRONTEND/src/'+f]==b['FRONTEND/src/'+f]
print('PASS all locked toolbar, icon, classroom, document selection and history files byte-identical')
css=[p for p in a if p.endswith('.css')];assert all(a[p]==b[p] for p in css)
print('PASS',len(css),'cumulative stylesheet files byte-identical')
for tag,data in [('v2938-baseline-sha256',a),('source-sha256-v2938',b)]:
 (new/'CHECKS'/f'{tag}.txt').write_text(''.join(f'{h}  {n}\n' for n,h in sorted(data.items())))
