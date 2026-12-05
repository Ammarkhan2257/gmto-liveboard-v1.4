"""Synthetic layout smoke test, not full app or native canvas QA."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os
fixture=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(320,700),(390,844),(768,1024),(844,390),(1440,900)]:
  for screen in ('dashboard','login','guest','editor','reviewer','reader','history','settings'):
   page=b.new_page(viewport={'width':w,'height':h},has_touch=w<1000)
   errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(fixture.as_uri()+'?screen='+screen)
   page.screenshot(path=str(out/f'{screen}-{w}x{h}.png'))
   assert not errors,(screen,w,errors)
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),(screen,w,'page overflow')
   if screen in ('history','settings'):
    assert page.evaluate('''()=>{const d=document.querySelector('dialog');const r=d.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&d.scrollWidth<=d.clientWidth+1}'''),(screen,w,'dialog overflow')
   page.close();print('PASS',screen,w,h)
 b.close()
