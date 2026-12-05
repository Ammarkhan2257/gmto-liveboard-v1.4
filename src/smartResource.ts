import { catalogue } from './libraryCatalog';
import {line,arrow,text,rect,ellipse,graph} from './teaching';
import type {Primitive,GraphKind} from './teaching';
export const resourceMeta=(id:string)=>({gmtoResourceId:id});
export function identifyResource(els:readonly {groupIds:readonly string[];customData?:Record<string,unknown>}[]){
 const id=els[0]?.customData?.gmtoResourceId;
 if(typeof id!=='string'||!els.every(e=>e.customData?.gmtoResourceId===id))return null;
 if(els.length>1&&!els[0].groupIds.some(g=>els.every(e=>e.groupIds.includes(g))))return null;
 return catalogue.find(t=>t.id===id)??null;
}
// Public practice copies contain no stored answer key. Tutors mark manually.
export function practiceParts(parts:readonly Primitive[]):Primitive[]{let i=0;return parts.map(p=>p.kind==='text'?{...p,text:`${++i}. ____`}:p);}
export const componentNames=['Cell','Battery','Resistor','Lamp','Switch','Ammeter','Voltmeter','Wire','Variable resistor','Diode','LED','Motor'] as const;
export type ComponentName=typeof componentNames[number];
export function circuitParts(name:ComponentName,label=''):Primitive[]{
 const p:Primitive[]=[]; const l=(a:[number,number],b:[number,number])=>line([a,b]);
 if(name==='Wire')p.push(l([0,25],[100,25]));
 else if(name==='Cell'||name==='Battery'){p.push(l([0,25],[40,25]),l([40,3],[40,47]),l([52,13],[52,37]));if(name==='Battery')p.push(l([64,3],[64,47]),l([76,13],[76,37]),l([76,25],[110,25]));else p.push(l([52,25],[100,25]));}
 else if(name==='Resistor'||name==='Variable resistor'){p.push(l([0,25],[25,25]),rect(25,13,50,24),l([75,25],[100,25]));if(name==='Variable resistor')p.push(arrow([20,48],[80,2]));}
 else if(name==='Switch'){p.push(l([0,25],[30,25]),ellipse(27,22,6,6),ellipse(67,22,6,6),l([30,25],[65,5]),l([73,25],[100,25]));}
 else if(name==='Diode'||name==='LED'){p.push(l([0,25],[30,25]),line([[30,8],[30,42],[65,25],[30,8]]),l([65,8],[65,42]),l([65,25],[100,25]));if(name==='LED')p.push(arrow([45,8],[55,-7]),arrow([60,8],[70,-7]));}
 else {p.push(l([0,25],[30,25]),ellipse(30,5,40,40),l([70,25],[100,25]));if(name==='Lamp')p.push(l([36,11],[64,39]),l([64,11],[36,39]));else p.push(text(43,13,name==='Ammeter'?'A':name==='Voltmeter'?'V':'M',19));}
 if(label.trim())p.push(text(15,52,label.trim().slice(0,80),16));return p;
}
export function labelParts(x:number,y:number,endX:number,endY:number,value:string):Primitive[]{if(![x,y,endX,endY].every(Number.isFinite))throw Error('Invalid label position');return [arrow([endX,endY],[x,y]),text(endX+8,endY-10,value.trim().slice(0,120)||'____',18)];}
export function graphAddition(kind:GraphKind,a:number,b:number,c:number){return graph(kind,a,b,c);}
export function extraParts(kind:string,label:string):Primitive[]{switch(kind){case 'Nucleus':return [ellipse(0,0,56,48,'#e6dff5','#8464b7'),ellipse(20,15,16,16,'#a28bc9','#8464b7'),...(label.trim()?[text(0,52,label,16)]:[])];case 'Mitochondrion':return [ellipse(0,0,80,36,'#ffe9cc','#b87e3a'),line([[11,18],[22,8],[30,28],[40,8],[50,28],[60,8],[69,18]],'#b87e3a'),...(label.trim()?[text(0,40,label,16)]:[])];case 'Chloroplast':return [ellipse(0,0,80,38,'#dcefdc','#287a63'),...Array.from({length:3},(_,i)=>[rect(15+i*20,8,10,20,'#9bcaa0','#287a63'),line([[15+i*20,18],[25+i*20,18]],'#287a63',1)]).flat(),...(label.trim()?[text(0,42,label,16)]:[])];case 'Vacuole':return [ellipse(0,0,100,70,'#cce5fa','#2563a6'),...(label.trim()?[text(0,74,label,16)]:[])];case 'Ribosome':return [ellipse(0,0,15,12,'#7a95b8'),...(label.trim()?[text(0,16,label,16)]:[])];case 'Electron':return [ellipse(0,0,12,12,'#2563a6'),...(label.trim()?[text(18,0,label,16)]:[])];case 'Structure':return [ellipse(0,0,62,32,'#e6f4ef','#287a63'),text(0,40,label||'Structure',16)];case 'Point':return [ellipse(0,0,8,8,'#2563a6'),text(12,0,label||'P',16)];case 'Angle':return [line([[0,40],[40,40],[65,0]]),text(45,24,label||'θ',18)];case 'Table row':return [rect(0,0,100,35),rect(100,0,100,35),text(8,8,label,16)];default:return [text(0,0,label||'____',18)];}}
