export type DockBounds = readonly [number,number,number,number];
export type DockPoint={x:number;y:number};
export type DockMap={scale:number;ox:number;oy:number};
export type DeviceMode='auto'|'mouse'|'trackpad'|'touch';
export const ZOOM_PRESETS=[.25,.5,.75,.9,1,1.25,1.5,2,3,4,5,7.5,10];
export const clamp=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));
export const clampZoom=(z:number)=>Number.isFinite(z)?clamp(z,.1,10):1;
export function zoomStep(z:number,dir:number){const safe=clampZoom(z);return clampZoom(safe*(dir>0?1.2:1/1.2));}
export function pointToScene(p:DockPoint,m:DockMap):DockPoint{return {x:(p.x-m.ox)/m.scale,y:(p.y-m.oy)/m.scale};}
export function boundsCenter(b:DockBounds):DockPoint{return {x:(b[0]+b[2])/2,y:(b[1]+b[3])/2};}
export function contains(b:DockBounds,p:DockPoint){return p.x>=b[0]&&p.x<=b[2]&&p.y>=b[1]&&p.y<=b[3];}
export function viewportAt(b:DockBounds,p:DockPoint):DockBounds{const w=(b[2]-b[0])/2,h=(b[3]-b[1])/2;return [p.x-w,p.y-h,p.x+w,p.y+h];}
export function dragOffset(b:DockBounds,p:DockPoint):DockPoint{const c=boundsCenter(b);return contains(b,p)?{x:c.x-p.x,y:c.y-p.y}:{x:0,y:0};}
export function targetCenter(p:DockPoint,offset:DockPoint):DockPoint{return {x:p.x+offset.x,y:p.y+offset.y};}
export function mapExtent(content:DockBounds,view:DockBounds):DockBounds{const a=Math.min(content[0],view[0]),b=Math.min(content[1],view[1]),c=Math.max(content[2],view[2]),d=Math.max(content[3],view[3]);const px=Math.max(1,(c-a)*.08),py=Math.max(1,(d-b)*.08);return [a-px,b-py,c+px,d+py];}
export function validBounds(b:DockBounds){return b.every(Number.isFinite)&&b[2]>=b[0]&&b[3]>=b[1];}
export function zoomAt(scroll:DockPoint,p:DockPoint,old:number,next:number):DockPoint{return {x:scroll.x+p.x/next-p.x/old,y:scroll.y+p.y/next-p.y/old};}
export function readDevice(value:string|null):DeviceMode{return value==='mouse'||value==='trackpad'||value==='touch'?value:'auto';}
export function sliderValue(z:number){return Math.round(Math.log(clampZoom(z)/.1)/Math.log(100)*1000);}
export function sliderZoom(v:number){return clampZoom(.1*Math.pow(100,clamp(v,0,1000)/1000));}
