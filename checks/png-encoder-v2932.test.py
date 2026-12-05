# Real Chromium canvas / FileReader test, not a PDF.js or Excalidraw end-to-end test.
import json, os, pathlib, subprocess
from playwright.sync_api import sync_playwright
source=pathlib.Path(__file__).resolve().parent.parent/'FRONTEND/src/classroomPerformanceV2932.ts'
env={**os.environ,'NODE_PATH':subprocess.check_output(['npm','root','-g'],text=True).strip()}
code=subprocess.check_output(['node','-e',"const ts=require('typescript'),fs=require('fs');console.log(ts.transpileModule(fs.readFileSync(process.argv[1],'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)",str(source)],env=env,text=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page()
    page.set_content('<canvas width="640" height="480"></canvas>')
    result=page.evaluate('''async code=>{
      const m={exports:{}}; new Function('require','module','exports',code)(()=>({}),m,m.exports);
      const {encodeOnlinePdfImage,pngDataUrlLength}=m.exports;
      const c=document.querySelector('canvas'),ctx=c.getContext('2d',{alpha:false});
      ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#15273d';ctx.font='24px sans-serif';ctx.fillText('Synthetic worksheet: x² + 3x = 18',25,50);
      for(let y=75;y<460;y+=25){ctx.beginPath();ctx.moveTo(20,y);ctx.lineTo(620,y);ctx.stroke()}
      const old=c.toDataURL('image/png');const url=await encodeOnlinePdfImage(c,1000000);const img=new Image();img.src=url;await img.decode();
      const out=document.createElement('canvas');out.width=c.width;out.height=c.height;const dest=out.getContext('2d');dest.drawImage(img,0,0);const a=ctx.getImageData(0,0,c.width,c.height).data,b=dest.getImageData(0,0,c.width,c.height).data;
      let rejected=false;try{await encodeOnlinePdfImage(c,url.length-1)}catch(e){rejected=/budget/.test(e.message)}
      const exact=await encodeOnlinePdfImage(c,url.length);
      let failed=false;try{await encodeOnlinePdfImage({toBlob(cb){cb(null)}},1000000)}catch(e){failed=/encoding failed/.test(e.message)}
      const blob=await new Promise(r=>c.toBlob(r,'image/png'));
      return {checks:[url.startsWith('data:image/png;base64,'),img.width===640,img.height===480,a.every((x,i)=>x===b[i]),url.length===pngDataUrlLength(blob.size),rejected,exact===url,failed],oldChars:old.length,newChars:url.length}
    }''',code)
    browser.close()
assert all(result['checks']), result
print(f"{sum(result['checks'])}/{len(result['checks'])} real Chromium PNG encoder assertions passed; synthetic worksheet PNG chars old={result['oldChars']} new={result['newChars']} (not a network benchmark).")
