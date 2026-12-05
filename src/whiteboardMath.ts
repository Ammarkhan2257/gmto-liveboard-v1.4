export type Bounds = readonly [number,number,number,number];
export function mapBounds(b:Bounds,w=176,h=90){
 if(!b.every(Number.isFinite)||b[2]<b[0]||b[3]<b[1]||w<=16||h<=16)return null;
 const scale=Math.min((w-16)/Math.max(1,b[2]-b[0]),(h-16)/Math.max(1,b[3]-b[1]));
 const ox=(w-(b[2]-b[0])*scale)/2-b[0]*scale,oy=(h-(b[3]-b[1])*scale)/2-b[1]*scale;
 return {scale,ox,oy};
}
export function remaining(end:number,now:number){return Math.max(0,Math.ceil((end-now)/1000));}
export function timerLabel(seconds:number){const s=Math.max(0,Math.floor(seconds));return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;}
export function validDuration(minutes:number,seconds:number){return Number.isInteger(minutes)&&Number.isInteger(seconds)&&minutes>=0&&minutes<=120&&seconds>=0&&seconds<=59&&minutes*60+seconds>0&&minutes*60+seconds<=7200;}
