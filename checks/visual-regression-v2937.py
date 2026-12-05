"""Exact scope regression against v2.9.36. Run with path to extracted prior archive."""
from pathlib import Path
import sys,hashlib,re
old=Path(sys.argv[1]);new=Path(__file__).resolve().parents[1]
def source(root):
 return {p.relative_to(root).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for top in ['BACKEND','FRONTEND','REALTIME'] for p in (root/top).rglob('*') if p.is_file()}
a,b=source(old),source(new)
added={'FRONTEND/src/'+n for n in ['GmtoIcon.tsx','gmtoIconPathsV2937.ts','gmto-ui-v2937.css']}
changed={'FRONTEND/src/'+n for n in ['OnlineApp.tsx','WhiteboardControls.tsx','DashboardIcon.tsx','ClassroomDock.tsx','BoardPeople.tsx']}
assert set(a)-set(b)==set()
assert set(b)-set(a)==added
assert {n for n in a if a[n]!=b[n]}==changed
print('PASS scope:',len(a)-len(changed),'unchanged;',len(changed),'modified;',len(added),'new; zero removed')
s=lambda root,n:(root/'FRONTEND/src'/n).read_text()
assert s(new,'OnlineApp.tsx').replace("import './gmto-ui-v2937.css';\n","")==s(old,'OnlineApp.tsx')
print('PASS editor/saving/API/permissions logic byte-identical apart from stylesheet import')
for n in ['ClassroomDock.tsx','BoardPeople.tsx']:
 def strip(source):
  source=source.replace("import {GmtoIcon} from './GmtoIcon';\n","")
  source=re.sub(r'const icons=\{[^\n]*\n','',source)
  return re.sub(r'function Icon\([^\n]*\n','',source)
 assert strip(s(old,n))==strip(s(new,n)),n
 print('PASS',n,'non-icon logic unchanged')
def normalize(source):
 source=source.replace("import {GmtoIcon} from './GmtoIcon';\n","").replace("import type {GmtoIconName} from './gmtoIconPathsV2937';\n","")
 source=re.sub(r'const paths=\{.*?\} as const;\n','',source,flags=re.S)
 source=re.sub(r'type IconName=[^\n]*\n','',source)
 source=re.sub(r'function Icon\([^\n]*\n','',source)
 return source.replace("navAction('history','Version history'","navAction('file','Version history'")
assert normalize(s(old,'WhiteboardControls.tsx'))==normalize(s(new,'WhiteboardControls.tsx'))
print('PASS whiteboard tools, handlers, guest modes, menus and shortcuts unchanged except icon rendering')
for tag,data in [('v2937-baseline-sha256',a),('source-sha256-v2937',b)]:
 (new/'CHECKS'/f'{tag}.txt').write_text(''.join(f'{h}  {n}\n' for n,h in sorted(data.items())))
