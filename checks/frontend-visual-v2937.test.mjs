import assert from 'node:assert/strict';
import {readFileSync,existsSync,realpathSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {gmtoIconPaths as icons} from '../FRONTEND/src/gmtoIconPathsV2937.ts';
const root=path.resolve(process.argv[2]),src=path.join(root,'src'),require=createRequire(path.join(root,'package.json')),postcss=require('postcss');
const seen=new Set(),styles=[],missing=[];
function visit(file){
 if(seen.has(file))return;
 seen.add(file);if(file.endsWith('.css')){styles.push(file);return;}
 const s=readFileSync(file,'utf8');
 for(const m of s.matchAll(/(?:from\s+|import\s+)['"]([^'"]+)['"]/g)){
  if(!m[1].startsWith('.'))continue;
  const base=path.resolve(path.dirname(file),m[1]);
  const candidates=[base,base+'.ts',base+'.tsx',base+'.css',path.join(base,'index.ts'),path.join(base,'index.tsx')];
  const hit=candidates.find(f=>existsSync(f));if(!hit){missing.push(base);continue;}
  if(/\.(tsx?|css)$/.test(hit))visit(realpathSync(hit));
 }
}
visit(realpathSync(path.join(src,'main.tsx')));visit(realpathSync(path.join(src,'OnlineApp.tsx')));
assert.deepEqual(missing,[]);console.log('PASS',seen.size,'local modules/styles; no missing import');
let count=0;for(const file of styles){const ast=postcss.parse(readFileSync(file,'utf8'),{from:file});ast.walkRules(()=>count++);}
console.log('PASS',styles.length,'stylesheets parsed;',count,'CSS rules');
assert.equal(styles.at(-1),realpathSync(path.join(src,'gmto-ui-v2937.css')));console.log('PASS visual override loaded last in online source graph');
const values=Object.values(icons);assert.equal(values.length,63);assert.equal(new Set(values).size,63);
for(const [name,p] of Object.entries(icons)){assert.match(p,/^[Mm][0-9]/,name);assert.match(p,/^[MmLlHhVvCcSsQqTtAaZz0-9.,+\s-]+$/,name);}
console.log('PASS 63 distinct path geometries and valid command alphabet');
const ui=readFileSync(path.join(src,'GmtoIcon.tsx'),'utf8');
for(const s of ['viewBox="0 0 24 24"','stroke="currentColor"','aria-hidden="true"','focusable="false"','gmtoIconPaths[name]'])assert.ok(ui.includes(s),s);
console.log('PASS shared decorative SVG access contract');
for(const f of ['WhiteboardControls.tsx','ClassroomDock.tsx','BoardPeople.tsx','DashboardIcon.tsx']){
 const s=readFileSync(path.join(src,f),'utf8');assert.ok(s.includes('<GmtoIcon'),f);
 for(const m of s.matchAll(/(?:<Icon name="|navAction\('|\btool\(')([a-zA-Z]+)(?:"|')/g))assert.ok(m[1] in icons,f+' '+m[1]);
}
console.log('PASS four UI components share the icon system and literal icon references resolve');
const css=readFileSync(path.join(src,'gmto-ui-v2937.css'),'utf8'),ast=postcss.parse(css);
let rules=0;
ast.walkRules(r=>{rules++;assert.ok(!/\.excalidraw|\.lb-canvas\b/.test(r.selector),'native drawing engine selector changed');
 assert.ok(!/^\s*(?:button|a|input|svg|body|html)\b/.test(r.selector),'unscoped global selector');});
assert.ok(css.includes('prefers-reduced-motion:reduce'));assert.ok(css.includes(':focus-visible'));assert.ok(css.includes('max-width:360px'));assert.ok(css.includes('min-height:44px'));
console.log('PASS',rules,'scoped visual rules; responsive, focus and reduced motion contract');
const L=c=>{const a=c.match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2];};
function contrast(a,b){const [x,y]=[L(a),L(b)].sort((a,b)=>b-a);return (x+.05)/(y+.05);}
for(const [a,b] of [['23354d','ffffff'],['53647a','ffffff'],['53647a','f6f8fb'],['24569a','ffffff'],['24569a','e9f1fc'],['3978cb','ffffff']]){const n=contrast(a,b);assert.ok(n>=(a==='3978cb'?3:4.5));console.log('PASS contrast #'+a+' / #'+b,n.toFixed(2)+':1');}
