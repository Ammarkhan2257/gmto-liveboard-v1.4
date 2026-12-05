import { cp, mkdir, access } from 'node:fs/promises';
import { resolve } from 'node:path';
const base=resolve('node_modules/pdfjs-dist');
await access(resolve(base,'package.json'));
const target=resolve('public/gmto-pdf-assets');await mkdir(target,{recursive:true});
for(const name of ['cmaps','standard_fonts','wasm','iccs']){
  try{await access(resolve(base,name));}catch{console.log(`Optional ${name} folder absent`);continue;}
  await cp(resolve(base,name),resolve(target,name),{recursive:true});console.log(`Copied ${name}`);
}
console.log('Local PDF assets prepared.');
