import {CANVAS_LIMITS,readScene} from './infiniteCanvas';
import type {Participant} from './boardPresence';

// Lower bound only: final appendPdfScenes preflight still checks the whole escaped request.
// Normalize exactly as appendPdfScenes does, so whitespace in an imported base is not counted twice.
export function remainingPdfImageChars(base:string):number {
 const normalized=JSON.stringify(readScene(base));
 const bytes=new TextEncoder().encode(JSON.stringify({base:2147483647,operation:'00000000-0000-4000-8000-000000000000',scene:normalized})).length;
 return Math.max(0,CANVAS_LIMITS.requestBytes-bytes);
}
export function pngDataUrlLength(bytes:number):number {
 if(!Number.isSafeInteger(bytes)||bytes<=0)throw Error('Empty or invalid PDF render.');
 return 'data:image/png;base64,'.length+4*Math.ceil(bytes/3);
}
export function assertPdfImageBudget(chars:number,remaining:number):void {
 if(!Number.isSafeInteger(chars)||chars<=0||!Number.isSafeInteger(remaining)||chars>remaining)throw Error('Rendered PDF pages exceed the remaining board storage budget. Import fewer pages or use a new lesson. Nothing was imported.');
}
// Asynchronous, lossless PNG encoding; validate before allocating the base64 data URL.
export async function encodeOnlinePdfImage(canvas:HTMLCanvasElement,remaining:number):Promise<string>{
 const blob=await new Promise<Blob>((resolve,reject)=>{try{canvas.toBlob(b=>b?resolve(b):reject(Error('PDF image encoding failed.')),'image/png');}catch(e){reject(e);}});
 if(blob.type!=='image/png')throw Error('Unexpected PDF image format.');
 assertPdfImageBudget(pngDataUrlLength(blob.size),remaining);
 const url=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>typeof reader.result==='string'?resolve(reader.result):reject(Error('PDF image reading failed.'));reader.onerror=()=>reject(Error('PDF image reading failed.'));reader.onabort=()=>reject(Error('PDF image reading cancelled.'));reader.readAsDataURL(blob);});
 if(!url.startsWith('data:image/png;base64,')||url.length!==pngDataUrlLength(blob.size))throw Error('Invalid encoded PDF image.');
 assertPdfImageBudget(url.length,remaining);return url;
}
// Keep exact participant values; no rounding of cursor positions or permissions.
export function presenceKey(people:readonly Participant[]):string{return JSON.stringify(people);}
export function presenceDelay(hidden:boolean,denied:boolean):number{return denied?15000:hidden?8000:5000;}
