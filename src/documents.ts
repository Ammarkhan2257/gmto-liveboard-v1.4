import { convertToExcalidrawElements, exportToBlob, getCommonBounds, serializeAsJSON } from '@excalidraw/excalidraw';
import { newPage } from './workspace';
import type { Page } from './workspace';
import { PDF_LIMITS, parsePageRange, renderScale, pdfPageSize } from './pdfRules';
import {assertPdfImageBudget,encodeOnlinePdfImage} from './classroomPerformanceV2932';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
type Skeleton=NonNullable<Parameters<typeof convertToExcalidrawElements>[0]>[number];
type ExportOptions=Parameters<typeof exportToBlob>[0];
type SceneFiles=NonNullable<ExportOptions['files']>;
export async function importPdf(file:File, capacity:number, progress:(s:string)=>void, online?:{maxImageChars:number}):Promise<Page[]> {
  if(file.size<5||file.size>PDF_LIMITS.fileBytes)throw new Error('Choose a PDF no larger than 25 MB.');
  if(!capacity)throw new Error('Workspace page limit reached.');
  if(online)assertPdfImageBudget(1,online.maxImageChars);
  const bytes=new Uint8Array(await file.arrayBuffer());
  if(!new TextDecoder().decode(bytes.subarray(0,1024)).includes('%PDF-'))throw new Error('This file does not have a PDF header.');
  const pdfjs=await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc=workerUrl;
  const root=new URL(`${import.meta.env.BASE_URL}gmto-pdf-assets/`,location.origin).href;
  const task=pdfjs.getDocument({data:bytes, cMapUrl:root+'cmaps/', cMapPacked:true, standardFontDataUrl:root+'standard_fonts/', wasmUrl:root+'wasm/', enableXfa:false, disableWorkerRendering:true, maxImageSize:16000000});
  try {
    const doc=await task.promise;
    const selection=prompt(`PDF contains ${doc.numPages} pages. Enter page numbers (e.g. 1,3-5), or all. Maximum ${Math.min(capacity,PDF_LIMITS.importPages)} per import.`,doc.numPages<=Math.min(capacity,PDF_LIMITS.importPages)?'all':'1');
    if(selection===null)return [];
    const numbers=parsePageRange(selection,doc.numPages,capacity);
    const pages:Page[]=[];let total=0;
    for(const [i,n] of numbers.entries()){
      progress(`Rendering PDF page ${n} (${i+1}/${numbers.length})…`);
      const page=await doc.getPage(n);const canvas=document.createElement('canvas');
      try {
        const base=page.getViewport({scale:1});const vp=page.getViewport({scale:renderScale(base.width,base.height)});
        canvas.width=Math.max(1,Math.floor(vp.width));canvas.height=Math.max(1,Math.floor(vp.height));
        const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw new Error('Canvas unavailable.');
        // Both canvas and context are passed for the PDF.js 6 render interface.
        await page.render({canvas,canvasContext:ctx,viewport:vp,background:'rgb(255,255,255)'} as Parameters<typeof page.render>[0]).promise;
        const dataURL=online?await encodeOnlinePdfImage(canvas,Math.min(online.maxImageChars,PDF_LIMITS.totalImageChars)-total):canvas.toDataURL('image/png');total+=dataURL.length;
        if(total>PDF_LIMITS.totalImageChars)throw new Error('Rendered pages exceed the 20 MB batch limit. Import fewer pages.');
        const id=crypto.randomUUID();const title=`${file.name.replace(/\.pdf$/i,'').slice(0,82)} · PDF ${n}`;
        const width=760,height=width*base.height/base.width;
        const elements=convertToExcalidrawElements([{type:'image',x:0,y:0,width,height,fileId:id,status:'saved',locked:true} as unknown as Skeleton]).map(el=>({...el,locked:true}));
        if(!elements.length||elements[0].type!=='image')throw new Error('Image element creation failed.');
        const files={[id]:{id,dataURL,mimeType:'image/png',created:Date.now()}} as unknown as SceneFiles;
        // The original PDF is never modified. Its rendered image is embedded in the ordinary workspace format.
        const scene=serializeAsJSON(elements, {viewBackgroundColor:'#ffffff'} as Parameters<typeof serializeAsJSON>[1],files as Parameters<typeof serializeAsJSON>[2],'local');
        const parsed=JSON.parse(scene);if(!parsed.files?.[id]||parsed.elements?.[0]?.fileId!==id)throw new Error('Worksheet image could not be embedded.');
        pages.push({...newPage(title),scene});
      } finally {canvas.width=0;canvas.height=0;page.cleanup();}
    }
    return pages;
  } finally {await task.destroy();}
}
export async function exportPdf(pages:readonly Page[],progress:(s:string)=>void,preserveBackground=false):Promise<Blob>{
  if(!pages.length||pages.length>PDF_LIMITS.exportPages)throw new Error('Export between 1 and 30 pages at a time.');
  const {PDFDocument}=await import('pdf-lib');const doc=await PDFDocument.create();
  doc.setTitle('GMTO LiveBoard lesson');doc.setCreator('GMTO LiveBoard');
  for(const [i,page] of pages.entries()){
    progress(`Exporting page ${i+1}/${pages.length}…`);
    const scene=page.scene?JSON.parse(page.scene):null;
    const elements=(scene?.elements??[]).filter((el:{isDeleted?:boolean})=>!el.isDeleted) as ExportOptions['elements'];
    if(!elements.length){doc.addPage([595.28,841.89]);continue;}
    const [x,y,X,Y]=getCommonBounds(elements);const w=X-x+20,h=Y-y+20;
    if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0||w*h>12_000_000||Math.max(w,h)>6000)throw new Error(`Page ${i+1} is too large for a safe export. Split the drawing across pages.`);
    const files=(scene?.files??{}) as SceneFiles;
    for(const el of elements){if(el.type==='image'&&(!el.fileId||!files[el.fileId]))throw new Error(`Page ${i+1} contains a missing image.`);}
    const blob=await exportToBlob({elements,files,appState:{...scene.appState,exportBackground:true,exportWithDarkMode:false,exportScale:1,viewBackgroundColor:preserveBackground?(scene.appState?.viewBackgroundColor??'#ffffff'):'#ffffff'},mimeType:'image/png',exportPadding:10});
    const image=await doc.embedPng(await blob.arrayBuffer());const [pw,ph]=pdfPageSize(image.width,image.height);const out=doc.addPage([pw,ph]);out.drawImage(image,{x:0,y:0,width:pw,height:ph});
  }
  const bytes=await doc.save();return new Blob([new Uint8Array(bytes)],{type:'application/pdf'});
}
