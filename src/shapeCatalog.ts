import {validColour,validFill,widths} from './toolPresets';
export type Point=[number,number];
const close=(p:Point[]):Point[]=>[...p,p[0]];
const radial=(n:number,inner=1,rotation=-Math.PI/2):Point[]=>close(Array.from({length:inner===1?n:n*2},(_,i):Point=>{const a=rotation+i*2*Math.PI/(inner===1?n:n*2),r=i%2===1?inner:1;return [50+46*r*Math.cos(a),50+46*r*Math.sin(a)];}));
const shape=(id:string,label:string,points:Point[])=>({id,label,points:close(points)});
export const extendedShapes=[
 shape('triangle','Triangle',[[50,6],[96,94],[4,94]]),shape('right-triangle','Right triangle',[[5,5],[95,95],[5,95]]),shape('right-facing-triangle','Right-facing triangle',[[5,5],[95,50],[5,95]]),
 shape('parallelogram','Parallelogram',[[24,12],[96,12],[76,88],[4,88]]),shape('trapezoid','Trapezoid',[[25,10],[75,10],[95,90],[5,90]]),
 {id:'pentagon',label:'Pentagon',points:radial(5)},{id:'hexagon',label:'Hexagon',points:radial(6,1,0)},{id:'octagon',label:'Octagon',points:radial(8,1,Math.PI/8)},
 shape('block-arrow','Block arrow',[[5,34],[57,34],[57,10],[95,50],[57,90],[57,66],[5,66]]),shape('double-arrow','Double arrow',[[3,50],[32,13],[32,34],[68,34],[68,13],[97,50],[68,87],[68,66],[32,66],[32,87]]),shape('chevron','Chevron',[[5,12],[57,12],[95,50],[57,88],[5,88],[43,50]]),
 {id:'star',label:'Star',points:radial(5,.43)},{id:'burst',label:'Starburst',points:radial(12,.64)},shape('speech','Speech bubble',[[6,10],[94,10],[94,74],[53,74],[25,95],[29,74],[6,74]]),
 {id:'cloud',label:'Cloud',points:close(Array.from({length:72},(_,i):Point=>{const a=i*Math.PI/36,r=39+5*Math.cos(8*a);return [50+r*Math.cos(a),50+r*Math.sin(a)];}))},
] as const;
export type ExtendedShape=typeof extendedShapes[number];
export function shapeById(id:string){return extendedShapes.find(s=>s.id===id)}
export function shapePoints(id:string,x:number,y:number,w:number,h:number):Point[]{const s=shapeById(id);if(!s||![x,y,w,h].every(Number.isFinite)||w<2||h<2||w>100000||h>100000)throw Error('Invalid shape bounds');const xs=s.points.map(p=>p[0]),ys=s.points.map(p=>p[1]);const loX=Math.min(...xs),loY=Math.min(...ys),dx=Math.max(...xs)-loX,dy=Math.max(...ys)-loY;return s.points.map(([a,b])=>[x+(a-loX)/dx*w,y+(b-loY)/dy*h]);}
export function dragBounds(a:Point,b:Point,square=false){if(![...a,...b].every(Number.isFinite))throw Error('Invalid pointer');let dx=b[0]-a[0],dy=b[1]-a[1];if(square){const z=Math.max(Math.abs(dx),Math.abs(dy));dx=(dx<0?-1:1)*z;dy=(dy<0?-1:1)*z;}return {x:Math.min(a[0],a[0]+dx),y:Math.min(a[1],a[1]+dy),w:Math.abs(dx),h:Math.abs(dy)};}
export function safeShapeStyle(v:{colour:string;fill:string;width:number;opacity:number;style:string}){if(!validColour(v.colour)||!validFill(v.fill)||!widths.includes(v.width)||![20,25,35,50,75,100].includes(v.opacity)||!['solid','dashed','dotted'].includes(v.style))throw Error('Invalid shape style');return v;}
