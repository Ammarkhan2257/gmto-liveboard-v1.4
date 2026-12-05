from pathlib import Path
from playwright.sync_api import sync_playwright
from base64 import b64encode
base=Path('base.css').read_text()
css=Path('patch/FRONTEND/src/gmto-dashboard-v2913.css').read_text()
mobile=Path('FRONTEND/src/gmto-mobile-v2914.css').read_text()
svg=b64encode(b'<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900"><rect width="600" height="900" fill="white"/><path d="M30 70L550 700L40 800" fill="none" stroke="#e44" stroke-width="12"/></svg>').decode()
card=lambda title,body,status='':f'''<article class="gm-board-card"><button class="gm-board-open"><div class="gm-board-thumb"><div class="gm-preview" style="background:white">{body}</div></div><div class="gm-board-caption"><b title="{title}">{title}</b><small>Dec 04, 2026</small>{status}</div></button><details class="gm-board-actions"><summary aria-label="Actions">⋮</summary><div><button>Rename</button><button>Duplicate</button><button>Archive</button></div></details></article>'''
content=''.join([card('Lesson Number 4',f'<img src="data:image/svg+xml;base64,{svg}">'),card('Physics lesson 1', '<div class="gm-preview-empty"><small>Blank board</small></div>'),card('Extremely long board name with several words for testing the title truncation and fixed card sizes','<div class="gm-preview-empty"><small>Preview unavailable</small></div>','<span class="gm-board-state closed">Archived · read-only</span>')]*3)
html=f'''<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>*{{box-sizing:border-box}}body{{margin:0}}{base}{css}{mobile}</style><main class="lb-online gm-dashboard-shell gm-dashboard-v2913"><header class="gm-header"><b>GMTO LiveBoard</b></header><div class="gm-layout"><aside class="gm-nav"><button>Home</button><button>Boards</button></aside><section class="gm-content"><div class="gm-title-row"><h1>Boards</h1></div><div class="gm-board-grid grid"><button class="gm-new-board">＋<b>New board</b></button>{content}</div></section></div></main>'''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 for w,h in [(1920,1080),(1440,900),(1280,720),(1024,768),(768,1024),(430,932),(390,844),(320,568),(873,393)]:
  page=b.new_page(viewport={'width':w,'height':h});page.set_content(html,wait_until='domcontentloaded',timeout=10000)
  page.wait_for_timeout(100)
  def metrics():return page.evaluate('''() => { const box=e=>{let r=e.getBoundingClientRect();return {w:r.width,h:r.height,x:r.x,y:r.y}};let grid=document.querySelector('.gm-board-grid');return {cards:[...document.querySelectorAll('.gm-board-card')].map(box),thumbs:[...document.querySelectorAll('.gm-preview')].map(box),tile:box(document.querySelector('.gm-new-board')),content:box(document.querySelector('.gm-content')),grid:box(grid),border:getComputedStyle(document.querySelector('.gm-board-card')).borderTopWidth,cols:getComputedStyle(grid).gridTemplateColumns} }''')
  a=metrics(); c=a['cards'];t=a['thumbs'];assert a['border']=='1px',a;assert max(x['w'] for x in c)-min(x['w'] for x in c)<1,a;assert max(x['h'] for x in c)-min(x['h'] for x in c)<1,a;assert all(abs(x['w']/x['h']-16/9)<.02 for x in t),a;assert abs(a['tile']['w']-c[0]['w'])<1,a;assert max(x['x']+x['w'] for x in c)<=a['content']['x']+a['content']['w']+1,a
  if w>=1200: assert abs(c[0]['w']-260)<1,a
  print(f'{w}x{h} grid: {c[0]["w"]:.1f}x{c[0]["h"]:.1f}, preview {t[0]["w"]:.1f}x{t[0]["h"]:.1f}, {a["cols"]} PASS',flush=True)
  if w==1440:page.screenshot(path='patch/CHECKS/dashboard-grid-fixture.png')
  page.locator('.gm-board-grid').evaluate("el=>el.className='gm-board-grid list'")
  a=metrics();c=a['cards'];t=a['thumbs'];assert max(x['w'] for x in c)-min(x['w'] for x in c)<1,a;assert max(x['h'] for x in c)-min(x['h'] for x in c)<1,a;assert max(x['w'] for x in t)-min(x['w'] for x in t)<1,a;assert all(abs(x['w']/x['h']-16/9)<.02 for x in t),a;assert max(x['x']+x['w'] for x in c)<=a['content']['x']+a['content']['w']+1,a
  print(f'{w}x{h} list: preview {t[0]["w"]:.1f}x{t[0]["h"]:.1f} PASS',flush=True)
  page.close()
 b.close()
