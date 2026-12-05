export type LaserPoint={x:number;y:number};
export function validLaser(p:unknown):p is LaserPoint {if(!p||typeof p!=='object')return false;const a=p as LaserPoint;return typeof a.x==='number'&&typeof a.y==='number'&&Number.isFinite(a.x)&&Number.isFinite(a.y)&&Math.abs(a.x)<=1e7&&Math.abs(a.y)<=1e7;}
export function liveLaser(p:LaserPoint|null,at:number,now:number,maxAge=3500):LaserPoint|null{return validLaser(p)&&Number.isFinite(at)&&Number.isFinite(now)&&now>=at&&now-at<=maxAge?p:null;}
export function laserPayload(p:LaserPoint|null){return {laser_x:p?.x??null,laser_y:p?.y??null};}
export function screenPoint(p:LaserPoint,a:{scrollX:number;scrollY:number;offsetLeft:number;offsetTop:number;zoom:{value:number}}){return {x:(p.x+a.scrollX)*a.zoom.value+a.offsetLeft,y:(p.y+a.scrollY)*a.zoom.value+a.offsetTop};}
