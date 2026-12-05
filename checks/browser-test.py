from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
root=Path(sys.argv[1]); fixture=Path(sys.argv[2]); preview=Path(sys.argv[3]); errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 def setup(nonadmin=False,fail=False,width=1440):
  page=b.new_page(viewport={'width':width,'height':900});page.set_default_timeout(3000);page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content('<div id="root"></div><style>body{margin:0;padding:24px}*{box-sizing:border-box}</style>')
  for css in ['index.css','online.css','gmto-guests-v297.css','gmto-team-v2919.css','gmto-staff-v2920.css','gmto-account-v2921.css']:page.add_style_tag(path=str(root/'src'/css))
  page.add_script_tag(path=str(root/'node_modules/react/umd/react.production.min.js'));page.add_script_tag(path=str(root/'node_modules/react-dom/umd/react-dom.production.min.js'))
  page.evaluate(f'window.nonAdmin={str(nonadmin).lower()};window.failReads={str(fail).lower()}');page.add_script_tag(path=str(fixture));return page
 def enter(page):page.get_by_role('button',name='Account security',exact=True).click();page.get_by_role('heading',name='Tutor account security').wait_for()
 page=setup();enter(page);page.get_by_label('Tutor',exact=True).select_option('2');assert page.get_by_text('2026-12-04 07:00:00 (server time)',exact=True).is_visible();print('PASS real component metadata render')
 assert page.get_by_label('Tutor',exact=True).locator('option').count()==3;print('PASS only known tutor status selectable')
 assert page.get_by_role('button',name='Suspend tutor').is_disabled();print('PASS password required')
 page.screenshot(path=str(preview));page.get_by_label('Confirm your administrator password').fill('wrong');page.once('dialog',lambda d:d.accept());page.get_by_role('button',name='Suspend tutor').click();page.get_by_role('alert').get_by_text('Administrator password incorrect.').wait_for();print('PASS server error visible')
 page.get_by_label('Confirm your administrator password').fill('test-admin-password');page.once('dialog',lambda d:d.dismiss());page.get_by_role('button',name='Suspend tutor').click();assert page.evaluate("calls.filter(c=>c.path.endsWith('/status')).length")==1;print('PASS cancel sends nothing')
 page.once('dialog',lambda d:d.accept());page.get_by_role('button',name='Suspend tutor').click();page.get_by_text('Tutor suspended.',exact=True).wait_for();page.get_by_role('cell',name='Suspended',exact=True).wait_for();assert page.evaluate("calls.some(c=>c.enabled===false&&c.expected===true)");print('PASS suspend, refresh and audit')
 page.get_by_label('Confirm your administrator password').fill('test-admin-password');page.once('dialog',lambda d:d.accept());page.get_by_role('button',name='Reactivate tutor').click();page.get_by_text('Tutor reactivated.',exact=True).wait_for();page.get_by_role('cell',name='Reactivated',exact=True).wait_for();print('PASS reactivate and audit');page.close()
 page=setup(nonadmin=True);page.wait_for_timeout(100);assert page.get_by_role('button',name='Account security').count()==0;assert page.evaluate('calls.length')==0;print('PASS non-admin hidden');page.close()
 page=setup(fail=True);enter(page);page.get_by_role('alert').wait_for();assert page.get_by_label('Tutor',exact=True).is_disabled();print('PASS failed reads block account changes');page.close()
 page=setup(width=390);enter(page);page.get_by_label('Tutor',exact=True).select_option('2');assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth');print('PASS 390px account panel without document overflow');page.close()
 assert not errors,errors;print('PASS no uncaught browser exceptions');b.close()
