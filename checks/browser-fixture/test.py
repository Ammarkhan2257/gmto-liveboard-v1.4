from playwright.sync_api import sync_playwright
from pathlib import Path
count=0
def check(condition, msg):
 global count
 assert condition,msg
 count+=1
 print('PASS',msg)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 html=Path('lab/index.html').read_text();html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+Path('lab/style.css').read_text()+'</style>');
 for file in ['react.js','react-dom.js','turns.js']:html=html.replace('<script src="'+file+'"></script>','<script>'+Path('lab/'+file).read_text().replace('</script','<\\/script')+'</script>');
 page.set_content(html);page.set_default_timeout(3000); page.get_by_role('button',name='Raise hand').wait_for()
 check(page.get_by_role('button',name='Request writing').is_visible(),'reader request control')
 page.get_by_role('button',name='Raise hand').click();page.get_by_text('Hand raised',exact=True).wait_for();check(page.evaluate('last.at(-1).action')=='hand','raise hand sends request')
 page.get_by_role('button',name='Cancel').click();page.get_by_text('Request or turn ended').wait_for();check(page.evaluate('last.at(-1).token.length')==64,'cancel sends request identifier')
 page.get_by_role('button',name='Request writing').click();page.get_by_text('Writing requested').wait_for();check(page.evaluate('last.at(-1).action')=='edit','writing request sent')
 page.evaluate("show('guest',{state:'approved',kind:'edit',remaining:290},'reviewer')");page.get_by_text('Your turn · about 5 min left').wait_for();page.get_by_role('button',name='Explore to write').click();check(page.evaluate('window.explored')==True,'explore action')
 page.evaluate("show('guest',{base_role:'editor'},'editor')");page.get_by_role('button',name='Raise hand').wait_for();check(page.get_by_role('button',name='Request writing').count()==0,'editor does not request elevation')
 for w in [320,360,390,430]:
  page.set_viewport_size({'width':w,'height':780});page.evaluate("show('guest')");page.get_by_role('button',name='Request writing').wait_for();check(page.evaluate('document.documentElement.scrollWidth <= innerWidth'),f'no horizontal overflow {w}px');check(page.get_by_role('button',name='Request writing').bounding_box()['height']>=44,f'44px touch target {w}px')
 page.set_viewport_size({'width':1440,'height':900});page.evaluate("show('tutor',{state:'pending',kind:'edit',token:'a'.repeat(64),remaining:100})");page.get_by_role('button',name='Allow 5 min').wait_for();page.get_by_role('button',name='Allow 5 min').click();page.get_by_role('button',name='End turn').wait_for();check(page.evaluate('last.at(-1).action')=='approve','staff approval sends action');page.get_by_role('button',name='End turn').click();page.get_by_role('button',name='End turn').wait_for(state='detached');check(page.evaluate('last.at(-1).action')=='end','staff ends turn');check(page.locator('.gm2917-tutor-turn').count()==0,'no staff overlay without active request')
 page.evaluate("show('tutor',{state:'pending',kind:'hand',token:'b'.repeat(64),remaining:100})");page.get_by_role('button',name='Acknowledge').wait_for();page.get_by_role('button',name='Acknowledge').click();page.get_by_role('button',name='Acknowledge').wait_for(state='detached');check(page.evaluate('last.at(-1).action')=='acknowledge','acknowledge hand')
 page.evaluate("show('guest')");page.wait_for_timeout(100);check(not page.locator('.gm2917-guest-turn').is_visible(),'desktop guest bar hidden');check(not errors,'no browser exceptions');b.close()
print(f'{count} mocked component assertions passed')
