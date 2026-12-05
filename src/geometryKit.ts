import type {Primitive,Point} from './teaching';
export const shapeNames=['Triangle','Right triangle','Trapezium','Parallelogram','Pentagon','Hexagon','Circle','Angle','Ruler guide','Protractor guide','Compass construction','Exam question'] as const;
export type ShapeName=typeof shapeNames[number];
export type GeometryOptions={size:number;angle:number;colour:string;width:number;marks:number;question:string};
export const defaults:GeometryOptions={size:240,angle:60,colour:'#2563eb',width:2,marks:3,question:'Write the question here'};
export function geometry(name:ShapeName,o:GeometryOptions):Primitive[]{
 const {size:s,angle:a,colour:c,width:w,marks,question}=o;
 if(!shapeNames.includes(name)||!Number.isFinite(s)||s<100||s>600||!Number.isFinite(a)||a<1||a>179||!/^#[0-9a-f]{6}$/i.test(c)||![1,2,3,4].includes(w)||!Number.isInteger(marks)||marks<1||marks>30||typeof question!=='string'||question.length>160)throw new Error('Check the geometry settings.');
 const L=(points:Point[],color=c,width=w):Primitive=>({kind:'line',points,color,width});
 const P=(points:Point[])=>L([...points,points[0]]);
 const T=(x:number,y:number,text:string,size=16,color=c):Primitive=>({kind:'text',x,y,text,size,color});
 const E=(x:number,y:number,w:number,h:number):Primitive=>({kind:'ellipse',x,y,w,h,color:c,fill:'transparent'});
 const R=(x:number,y:number,w:number,h:number,fill='transparent',color=c):Primitive=>({kind:'rectangle',x,y,w,h,color,fill});
 const arc=(cx:number,cy:number,r:number,start:number,end:number,n=48):Point[]=>Array.from({length:n+1},(_,i)=>{const t=(start+(end-start)*i/n)*Math.PI/180;return[cx+r*Math.cos(t),cy-r*Math.sin(t)];});
 const poly=(n:number)=>P(Array.from({length:n},(_,i)=>{const t=(i*2*Math.PI/n)-Math.PI/2;return[s/2+s/2*Math.cos(t),s/2+s/2*Math.sin(t)];}));
 switch(name){
 case 'Triangle':return[poly(3)];
 case 'Right triangle':return[P([[0,0],[0,s*.7],[s,s*.7]]),L([[0,s*.7-18],[18,s*.7-18],[18,s*.7]])];
 case 'Trapezium':return[P([[s*.25,0],[s*.75,0],[s,s*.6],[0,s*.6]])];
 case 'Parallelogram':return[P([[s*.25,0],[s,0],[s*.75,s*.6],[0,s*.6]])];
 case 'Pentagon':return[poly(5)];case 'Hexagon':return[poly(6)];
 case 'Circle':return[E(0,0,s,s)];
 case 'Angle':{const t=a*Math.PI/180;return[L([[0,0],[s,0]]),L([[0,0],[s*Math.cos(t),-s*Math.sin(t)]]),L(arc(0,0,s*.25,0,a)),T(s*.34*Math.cos(t/2),-s*.34*Math.sin(t/2)-8,`${a}°`)];}
 case 'Ruler guide':return[R(0,0,s,50,'#fef3c7'),...Array.from({length:51},(_,i)=>L([[s*i/50,0],[s*i/50,i%5===0?20:9]],'#334155',1)),...Array.from({length:11},(_,i)=>T(s*i/10-4,25,String(i),12,'#334155'))];
 case 'Protractor guide':{const r=s/2;return[L(arc(r,r,r,0,180,90)),L([[0,r],[s,r]]),...Array.from({length:37},(_,i)=>{const t=i*5*Math.PI/180;const at=(d:number):Point=>[r+d*Math.cos(t),r-d*Math.sin(t)];return L([at(r),at(r-(i%2===0?12:6))],c,1);}),...Array.from({length:7},(_,i)=>{const t=i*30*Math.PI/180;return T(r+(r-24)*Math.cos(t)-8,r-(r-24)*Math.sin(t)-8,String(i*30),11);})];}
 case 'Compass construction':return[E(0,0,s,s),L([[s/2,s/2],[s,s/2]]),L([[s/2-5,s/2],[s/2+5,s/2]]),L([[s/2,s/2-5],[s/2,s/2+5]]),T(s*.72,s/2-22,'r'),T(s/2+5,s/2+8,'O')];
 case 'Exam question':{const q=question.trim()||'Write the question here';const lines:string[]=[];for(const word of q.split(/\s+/)){if(!lines.length||lines[lines.length-1].length+word.length+1>42)lines.push(word);else lines[lines.length-1]+=' '+word;}const height=Math.max(250,180+lines.length*24);return[R(0,0,560,height,'#ffffff','#cbd5e1'),T(20,16,'EXAM PRACTICE',18,'#1e3a8a'),T(485,16,`[${marks}]`,18,'#1e3a8a'),...lines.map((l,i)=>T(20,60+i*24,l,18,'#172033')),...Array.from({length:4},(_,i)=>L([[20,height-100+i*23],[540,height-100+i*23]],'#cbd5e1',1))];}
 }
}
