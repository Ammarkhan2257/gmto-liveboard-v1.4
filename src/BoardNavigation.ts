export const zoomLevels=[.25,.5,.75,.9,1,1.25,1.5,2,3,4];
export type Viewport={x:number;y:number;zoom:number};
export function validViewport(v:Viewport){return Number.isFinite(v.x)&&Number.isFinite(v.y)&&Math.abs(v.x)<=1e7&&Math.abs(v.y)<=1e7&&Number.isFinite(v.zoom)&&v.zoom>=.1&&v.zoom<=10;}
export function centeredScroll(v:Viewport,w:number,h:number){return {scrollX:w/(2*v.zoom)-v.x,scrollY:h/(2*v.zoom)-v.y};}
export function sceneCenter(a:{scrollX:number;scrollY:number;width:number;height:number;zoom:{value:number}}):Viewport{return {x:a.width/(2*a.zoom.value)-a.scrollX,y:a.height/(2*a.zoom.value)-a.scrollY,zoom:a.zoom.value};}
export function stepZoom(n:number,d:number){return d>0?(zoomLevels.find(v=>v>n+.001)??Math.max(n,4)):([...zoomLevels].reverse().find(v=>v<n-.001)??Math.min(n,.25));}
export function clampPanel(x:number,y:number,w:number,h:number,vw:number,vh:number){return {left:Math.max(8,Math.min(x,vw-w-8)),top:Math.max(8,Math.min(y,vh-h-8))};}
