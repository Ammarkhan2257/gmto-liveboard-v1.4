from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,re
root=Path(sys.argv[1]);fixture=Path(sys.argv[2]);output=Path(sys.argv[3]);errors=[]
# Traverse actual source entrypoints, in dependency order, including each local stylesheet once.
visited=set();styles=[];missing=[]
def visit(path):
 if path in visited:return
 visited.add(path)
 if path.suffix=='.css':styles.append(path);return
 if not path.exists():missing.append(str(path));return
 for name in re.findall(r'(?:from\s+|import\s+)[\'"]([^\'"]+)[\'"]',path.read_text()):
  if not name.startswith('.'):continue
  p=path.parent/name
  candidates=[p,p.with_suffix('.ts'),p.with_suffix('.tsx'),p.with_suffix('.css'),p/'index.ts',p/'index.tsx']
  match=next((x for x in candidates if x.is_file()),None)
  if match and match.suffix in ('.ts','.tsx','.css'):visit(match.resolve())
  elif not match:missing.append(str(p))
visit((root/'src/main.tsx').resolve());visit((root/'src/OnlineApp.tsx').resolve())
assert not missing,missing
print('PASS source dependency audit:',len(visited),'local modules/styles;',len(styles),'stylesheets')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 def setup(w,h):
  a=b.new_page(viewport={'width':w,'height':h});a.set_default_timeout(5000);a.on('pageerror',lambda e:errors.append(str(e)))
  a.route('http://127.0.0.1:8123/**',lambda r:r.fulfill(status=200,content_type='text/html',body='<html><head></head><body><div id="root"></div></body></html>'));a.goto('http://127.0.0.1:8123/')
  for css in styles:a.add_style_tag(path=str(css))
  a.add_script_tag(path=str(root/'node_modules/react/umd/react.development.js'));a.add_script_tag(path=str(root/'node_modules/react-dom/umd/react-dom.development.js'));a.add_script_tag(path=str(fixture))
  a.get_by_role('button',name=re.compile('Revision 4')).wait_for();return a
 def pick(a):a.get_by_role('button',name=re.compile('Revision 4')).click();a.get_by_role('img',name='Saved revision 4').wait_for()
 def restore(a):return a.get_by_role('button',name='Restore as new version')
 for w,h in [(320,700),(390,844),(768,1024),(1440,900)]:
  a=setup(w,h);pick(a)
  assert a.evaluate('''() => {const d=document.querySelector('dialog'); const r=d.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&d.scrollWidth<=d.clientWidth+1&&r.top>=0&&r.bottom<=innerHeight+1}''')
  assert restore(a).is_disabled();a.get_by_role('checkbox').check();assert restore(a).is_enabled()
  if w in [390,1440]:a.screenshot(path=str(output/f'history-{w}.png'))
  print('PASS dialog layout and confirmation',w,h)
  if w!=1440:a.close();continue
  a.evaluate('setClean(false)');assert restore(a).is_disabled();a.evaluate('setClean(true)');a.get_by_role('checkbox').check();a.evaluate('setRevision(6)');assert restore(a).is_disabled();a.get_by_text('The live board has changed.',exact=False).wait_for();a.evaluate('setRevision(5)');a.get_by_role('checkbox').check()
  a.evaluate('mock.fail=true');restore(a).click();a.get_by_role('alert').get_by_text('Conflict:',exact=False).wait_for();assert restore(a).is_disabled();print('PASS dirty page, stale revision, server conflict')
  a.evaluate('mock.fail=false');a.get_by_role('checkbox').check();restore(a).click();a.get_by_text('Restored as revision 6').wait_for();assert a.evaluate('mock.restores.length===2&&mock.restores[0].operation===mock.restores[1].operation');print('PASS retry reuses operation and successful restore')
  a.get_by_role('button',name='Refresh',exact=True).click();a.get_by_role('button',name=re.compile('Revision 5')).wait_for();a.evaluate('mock.tampered=true');a.get_by_role('button',name=re.compile('Revision 5')).click();a.get_by_role('alert').wait_for();assert restore(a).is_disabled();print('PASS tampered preview blocked')
  a.keyboard.press('Escape');a.get_by_role('dialog').wait_for(state='detached');print('PASS Escape closes modal');a.close()
 assert not errors,errors
 print('PASS no unhandled browser exceptions')
 b.close()
