import {exportToBlob,getCommonBounds} from '@excalidraw/excalidraw';
import {appendPdfScenes,readScene,exportBands,printSlices,CANVAS_LIMITS,mergeLegacyScenes} from './infiniteCanvas';
import type {CanvasElement,Bounds} from './infiniteCanvas';
import {importPdf} from './documents';
import {remainingPdfImageChars} from './classroomPerformanceV2932';
import type {Page} from './workspace';
type Options=Parameters<typeof exportToBlob>[0];
const bounds=(els:CanvasElement[]):Bounds=>getCommonBounds(els as unknown as Parameters<typeof getCommonBounds>[0]);
export async function importContinuousPdf(file:File,base:string,progress:(s:string)=>void){
 const scene=readScene(base);const capacity=Math.min(20,CANVAS_LIMITS.files-Object.keys(scene.files).length,CANVAS_LIMITS.elements-scene.elements.length);
 if(capacity<=0)throw Error('Board image or object limit reached.');
 const pages=await importPdf(file,capacity,progress,{maxImageChars:remainingPdfImageChars(base)});
 if(!pages.length)return null;
 return appendPdfScenes(base,pages.map(p=>{if(!p.scene)throw Error('PDF render was empty.');return p.scene;}),bounds);
}
export async function exportContinuousPdf(pages:readonly Page[],progress:(s:string)=>void):Promise<Blob>{
 const {PDFDocument,rgb}=await import('pdf-lib');const doc=await PDFDocument.create();doc.setTitle('GMTO LiveBoard lesson');doc.setCreator('GMTO LiveBoard');
 let count=0;const addBlank=()=>{if(++count>CANVAS_LIMITS.exportSheets)throw Error('Export exceeds 60 sheets.');doc.addPage([595.28,841.89]);};
 for(const page of pages){const scene=page.scene?readScene(page.scene):null;if(!scene){addBlank();continue;}const bands=exportBands(scene.elements,bounds);if(!bands.length){addBlank();continue;}
  for(const [i,band] of bands.entries()){
   progress(`Exporting content ${i+1}/${bands.length}…`);const b=bounds(band);const w=b[2]-b[0]+20,h=b[3]-b[1]+20;
   if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0||Math.max(w,h)>60000)throw Error('A connected drawing is too large to export safely.');
   const files=Object.fromEntries(band.filter(e=>e.type==='image').map(e=>{if(!e.fileId||!scene.files[e.fileId])throw Error('Missing board image.');return [e.fileId,scene.files[e.fileId]];})) as NonNullable<Options['files']>;
   const blob=await exportToBlob({elements:band as unknown as Options['elements'],files,appState:{...scene.appState,viewBackgroundColor:String(scene.appState.viewBackgroundColor??'#ffffff'),exportBackground:true,exportWithDarkMode:false,exportEmbedScene:false,exportScale:1},mimeType:'image/png',exportPadding:10,maxWidthOrHeight:3500});
   const image=await doc.embedPng(await blob.arrayBuffer());const p=printSlices(image.width,image.height);if(count+p.pages>CANVAS_LIMITS.exportSheets)throw Error('Export exceeds 60 sheets.');
   // Clip at the physical page boundary using image slices. Keep margins white, no giant canvas per lesson.
   for(let j=0;j<p.pages;j++){const sheet=doc.addPage([595.28,841.89]);const width=image.width*p.scale;const height=image.height*p.scale;const x=(595.28-width)/2;
    sheet.drawImage(image,{x,y:821.89-height+j*p.contentHeight,width,height});
    // Cover the overflow inside the page margins, while the PDF media box clips outside.
    sheet.drawRectangle({x:0,y:0,width:595.28,height:20,color:rgb(1,1,1)});sheet.drawRectangle({x:0,y:821.89,width:595.28,height:20,color:rgb(1,1,1)});count++;
   }
  }
 }
 if(!count)addBlank();const bytes=await doc.save();return new Blob([new Uint8Array(bytes)],{type:'application/pdf'});
}

export function combineLegacyPages(scenes:readonly string[]){return mergeLegacyScenes(scenes,bounds);}
