export const PDF_LIMITS = { fileBytes: 25 * 1024 * 1024, importPages: 20, exportPages: 30, pagePixels: 3_500_000, maxEdge: 2200, totalImageChars: 20 * 1024 * 1024 } as const;
export function parsePageRange(value: string, count: number, capacity: number): number[] {
  if (!Number.isSafeInteger(count) || count < 1 || capacity < 1) throw new Error('No available pages.');
  const max = Math.min(PDF_LIMITS.importPages, capacity);
  const result = new Set<number>();
  const input = value.trim().toLowerCase();
  if (input === 'all') { if (count > max) throw new Error(`Choose at most ${max} pages per import.`); return Array.from({length:count}, (_,i)=>i+1); }
  if (!input || input.length > 300) throw new Error('Enter page numbers or ranges, e.g. 1,3-5.');
  for (const part of input.split(',')) {
    const match = /^(\d+)\s*(?:-\s*(\d+))?$/.exec(part.trim());
    if (!match) throw new Error('Invalid page range.');
    const a=Number(match[1]), b=Number(match[2] ?? match[1]);
    if (!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a<1||b<a||b>count||b-a+1>max) throw new Error('Page range is outside the allowed document or import limit.');
    for(let n=a;n<=b;n++){result.add(n);if(result.size>max)throw new Error(`Choose at most ${max} pages.`);}
  }
  return [...result].sort((a,b)=>a-b);
}
export function renderScale(w:number,h:number):number {
  if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)throw new Error('Invalid PDF page size.');
  const s=Math.min(2,PDF_LIMITS.maxEdge/Math.max(w,h),Math.sqrt(PDF_LIMITS.pagePixels/(w*h)));
  if(!Number.isFinite(s)||s<=0||Math.min(w,h)*s<1)throw new Error('Unsupported PDF page proportions.');
  return s;
}
export function pdfPageSize(w:number,h:number):[number,number] {
  if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)throw new Error('Invalid export dimensions.');
  const scale=Math.min(.75,1000/Math.max(w,h));
  return [w*scale,h*scale];
}
