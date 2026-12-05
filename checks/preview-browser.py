from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
root=Path(sys.argv[1]); fixture=sys.argv[2]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);a=b.new_page(viewport={'width':1280,'height':800});a.set_default_timeout(7000);errors=[];a.on('pageerror',lambda e:errors.append(str(e)));a.set_content('<div id="root"></div>');a.evaluate('window.fixtureSearch=""');
 for f in ['online.css','gmto-dashboard-v2913.css','gmto-smart-dashboard.css','gmto-navigation-v2928.css']:a.add_style_tag(path=str(root/'src'/f))
 for f in ['react/umd/react.development.js','react-dom/umd/react-dom.development.js']:a.add_script_tag(path=str(root/'node_modules'/f))
 a.add_script_tag(path=fixture)
 card=lambda: a.get_by_role('link',name='Open Lesson 11 in new tab')
 card().locator('img').wait_for();a.wait_for_function('renders===3');assert a.evaluate('calls.filter(c=>c.p.includes("/preview?")).every(c=>c.p.includes("viewer=1")&&!c.p.includes("revision="))');print('PASS first authorized preview loads and renders',flush=True)
 a.get_by_role('button',name='Physics project',exact=False).first.click();card().locator('img').wait_for();a.wait_for_function('calls.filter(c=>c.p.includes("/preview?")&&c.p.includes("revision=0")).length>=2');assert a.evaluate('renders===3');print('PASS project revisit revalidates and reuses without rendering',flush=True)
 a.evaluate('window.previewRevision=1');a.get_by_role('button',name='Home',exact=True).click();card().locator('img').wait_for();a.wait_for_function('renders===6');print('PASS changed revision rerenders',flush=True)
 a.evaluate('window.denyPreview=11');a.get_by_role('button',name='Physics project',exact=False).first.click();card().get_by_text('Preview unavailable').wait_for();assert card().locator('img').count()==0;print('PASS denied revalidation hides cached image',flush=True)
 a.evaluate('window.denyPreview=0;window.previewViewer=2');a.get_by_role('button',name='Home',exact=True).click();card().get_by_text('Preview unavailable').wait_for();assert card().locator('img').count()==0;print('PASS viewer mismatch hides image',flush=True)
 assert not errors,errors;print('PASS no browser exceptions',flush=True);b.close()
