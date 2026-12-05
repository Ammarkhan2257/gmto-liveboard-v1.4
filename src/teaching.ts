// Original GMTO vector templates; no network, dependencies or evaluated expressions.
export type Point = [number, number];
export type Primitive = {kind:'line'|'arrow'; points:Point[]; color:string; width:number} | {kind:'rectangle'|'ellipse'; x:number;y:number;w:number;h:number;color:string; fill:string} | {kind:'text';x:number;y:number;text:string;size:number;color:string};
export type Category = 'Maths'|'Geometry'|'Physics'|'Chemistry'|'Biology'|'English';
export type Template = {id:string; category:Category; title:string; description:string; make:()=>Primitive[]};
const ink='#233e64', blue='#2563a6', green='#287a63', red='#b43b3b', gray='#bcc9d9';
export const line=(points:Point[],color=ink,width=2):Primitive=>({kind:'line',points,color,width});
export const arrow=(a:Point,b:Point,color=ink):Primitive=>({kind:'arrow',points:[a,b],color,width:2});
export const text=(x:number,y:number,t:string,size=20,color=ink):Primitive=>({kind:'text',x,y,text:t,size,color});
export const rect=(x:number,y:number,w:number,h:number,fill='transparent',color=ink):Primitive=>({kind:'rectangle',x,y,w,h,fill,color});
export const ellipse=(x:number,y:number,w:number,h:number,fill='transparent',color=ink):Primitive=>({kind:'ellipse',x,y,w,h,fill,color});
const poly=(p:Point[],color=ink)=>line([...p,p[0]],color);
const arc=(cx:number,cy:number,r:number,start:number,end:number,n=36):Point[]=>Array.from({length:n+1},(_,i)=>{const t=(start+(end-start)*i/n)*Math.PI/180;return [cx+r*Math.cos(t),cy+r*Math.sin(t)];});
const title=(t:string)=>text(0,0,t,24);
export function axes(n=5,step=26):Primitive[]{const a:Primitive[]=[];const c=n*step; for(let i=-n;i<=n;i++){const p=c+i*step; if(i!==0){a.push(line([[p,0],[p,2*c]],gray,1),line([[0,p],[2*c,p]],gray,1)); if(i%2===0){a.push(text(p-7,c+5,String(i),12),text(c+4,c-i*step-8,String(i),12));}}} a.push(arrow([0,c],[2*c+12,c]),arrow([c,2*c],[c,-12]),text(2*c+15,c-16,'x',16),text(c+8,-22,'y',16),text(c+4,c+4,'0',12));return a;}
export type GraphKind='linear'|'quadratic'|'sine'|'cosine';
export function graph(kind:GraphKind,a:number,b:number,c:number):Primitive[]{
  if(!['linear','quadratic','sine','cosine'].includes(kind)||![a,b,c].every(v=>Number.isFinite(v)&&Math.abs(v)<=20))throw new Error('Use finite coefficients from −20 to 20.');
  const p=axes(), step=26, origin=130; let run:Point[]=[];
  const flush=()=>{if(run.length>1)p.push(line(run,blue,3));run=[];};
  for(let i=0;i<=240;i++){const x=-5+10*i/240;const y=kind==='linear'?a*x+b:kind==='quadratic'?a*x*x+b*x+c:kind==='sine'?a*Math.sin(b*x)+c:a*Math.cos(b*x)+c;
    if(Math.abs(y)>5){flush();continue;}run.push([origin+x*step,origin-y*step]);}flush();
  const f=kind==='linear'?`y = ${a}x + (${b})`:kind==='quadratic'?`y = ${a}x² + (${b})x + (${c})`:`y = ${a} ${kind==='sine'?'sin':'cos'}(${b}x) + (${c}) (rad)`;p.push(text(0,290,f,18));return p;
}
const T=(id:string,category:Category,title:string,description:string,make:()=>Primitive[]):Template=>({id,category,title,description,make});
export const templates:Template[]=[
T('axes','Maths','Coordinate grid','Cartesian axes, −5 to 5',()=>axes()),
T('number-line','Maths','Number line','Integers −5 to 5',()=>[arrow([0,40],[340,40]),...Array.from({length:11},(_,i)=>[line([[20+i*30,33],[20+i*30,47]]),text(10+i*30,52,String(i-5),15)]).flat()]),
T('fraction','Maths','Fraction bar','Three of four equal parts',()=>[title('Fraction: 3/4'),...Array.from({length:4},(_,i)=>rect(i*65,45,65,55,i<3?'#cce5fa':'#ffffff')),text(0,115,'3 shaded parts out of 4',18)]),
T('place','Maths','Place value','Thousands to hundredths',()=>{const labels=['Thousands','Hundreds','Tens','Ones','Tenths','Hundredths'];return [title('Place value'),...labels.flatMap((l,i)=>[rect(i*85,42,85,86),text(i*85+5,50,l,13),line([[i*85,75],[(i+1)*85,75]],gray)])];}),
T('table','Maths','Value table','Two columns, five rows',()=>[title('Table of values'),...Array.from({length:6},(_,i)=>[rect(0,40+i*34,105,34),rect(105,40+i*34,105,34)]).flat(),text(45,45,'x',18),text(150,45,'y',18)]),
T('triangle','Geometry','Right triangle','Editable sides and angle marker',()=>[poly([[0,160],[0,0],[230,160]]),line([[0,140],[20,140],[20,160]]),text(6,170,'b',18),text(-25,65,'a',18),text(115,65,'c',18)]),
T('equilateral','Geometry','Equilateral triangle','Three equal editable sides',()=>[poly([[0,Math.sqrt(3)*90],[90,0],[180,Math.sqrt(3)*90]])]),
T('parallelogram','Geometry','Parallelogram','Editable four-sided polygon',()=>[poly([[0,100],[50,0],[230,0],[180,100]])]),
T('hexagon','Geometry','Regular hexagon','Six equal editable sides',()=>[poly(Array.from({length:6},(_,i)=>[100+90*Math.cos(i*Math.PI/3),100+90*Math.sin(i*Math.PI/3)] as Point))]),
T('trapezium','Geometry','Trapezium','One pair of parallel sides',()=>[poly([[0,110],[55,0],[175,0],[230,110]])]),
T('circle','Geometry','Circle + radius','Centre, radius and diameter',()=>[ellipse(0,0,200,200),line([[0,100],[200,100]]),ellipse(96,96,8,8,ink),text(143,76,'r',18),text(92,110,'O',18)]),
T('angle','Geometry','60° angle','Two rays and marked angle',()=>[arrow([30,150],[225,150]),arrow([30,150],[127.5,-18.875]),line(arc(30,150,55,-60,0)),text(87,112,'60°',18)]),
T('protractor','Geometry','Protractor guide','Static 0–180° guide; not a measuring overlay',()=>{const r=130,cx=145,cy=145;return [line(arc(cx,cy,r,180,360,72)),line([[15,145],[275,145]]),...Array.from({length:19},(_,i)=>{const a=(180+i*10)*Math.PI/180;const x=cx+r*Math.cos(a),y=cy+r*Math.sin(a);return [line([[x,y],[cx+(r-10)*Math.cos(a),cy+(r-10)*Math.sin(a)]],ink,1),...(i%3===0?[text(cx+(r-30)*Math.cos(a)-8,cy+(r-30)*Math.sin(a)-6,String(180-i*10),12)]:[])];}).flat(),ellipse(142,142,6,6,ink)];}),
T('ruler','Geometry','Ruler guide','Static 0–10 scale; arbitrary board units',()=>[rect(0,0,300,44,'#fff3ca'),...Array.from({length:51},(_,i)=>line([[i*6,0],[i*6,i%5===0?19:9]],ink,1)),...Array.from({length:11},(_,i)=>text(i*30-4,22,String(i),12))]),
T('parallel','Geometry','Parallel lines','Transversal for angle work',()=>[line([[0,40],[280,40]]),line([[0,130],[280,130]]),line([[50,175],[225,0]],blue),text(230,45,'l₁',16),text(230,135,'l₂',16)]),
T('vector','Physics','Force diagram','Balanced forces on a box',()=>[rect(120,80,80,60,'#e7f0fb'),arrow([160,80],[160,0],green),arrow([160,140],[160,220],red),arrow([120,110],[30,110],red),arrow([200,110],[290,110],green),text(170,0,'N',18),text(170,198,'mg',18),text(0,85,'F₁',18),text(270,85,'F₂',18)]),
T('wave','Physics','Transverse wave','Wave with equilibrium and wavelength',()=>[line([[0,90],[330,90]],gray),line(Array.from({length:81},(_,i)=>[i*4,90-55*Math.sin(i*2*Math.PI/40)] as Point),blue,3),line([[40,170],[200,170]]),line([[40,160],[40,180]]),line([[200,160],[200,180]]),text(110,177,'λ',20),arrow([40,90],[40,35],green),text(48,50,'A',18)]),
T('circuit','Physics','Series circuit','Cell, resistor, lamp and connecting wires',()=>[line([[0,0],[110,0]]),line([[125,0],[300,0],[300,45]]),line([[300,85],[300,130],[220,130]]),line([[150,130],[0,130],[0,0]]),line([[110,-21],[110,21]]),line([[125,-12],[125,12]]),rect(150,115,70,30),ellipse(280,45,40,40),line([[286,51],[314,79]]),line([[314,51],[286,79]]),text(96,24,'Cell',15),text(155,152,'R',18)]),
T('lens','Physics','Converging lens','Principal axis, optical centre and focal points',()=>[line([[0,100],[320,100]],gray),line(arc(100,100,100,-53.130102,53.130102)),line(arc(220,100,100,126.869898,233.130102)),ellipse(77,97,6,6,ink),ellipse(237,97,6,6,ink),text(70,110,'F',18),text(230,110,'F',18),arrow([35,100],[35,35],blue),text(5,8,'Object',16)]),
T('motion','Physics','Motion graph axes','Velocity versus time blank axes',()=>[arrow([20,230],[320,230]),arrow([20,230],[20,0]),text(230,238,'Time (s)',17),text(28,0,'Velocity (m/s)',17)]),
T('energy','Physics','Energy bars','Editable comparison chart',()=>[title('Energy transfers'),line([[0,200],[300,200]]),rect(40,80,70,120,'#cce5fa'),rect(175,130,70,70,'#c7e8d8'),text(33,212,'Initial',17),text(175,212,'Final',17)]),
T('atom','Chemistry','Shell diagram','Schematic electron shells (not to scale)',()=>[ellipse(0,0,210,210),ellipse(45,45,120,120),ellipse(88,88,34,34,'#dce9fb'),text(86,94,'+',18),ellipse(100,40,10,10,blue),ellipse(100,160,10,10,blue),text(0,225,'Add electrons / label nucleus',17)]),
T('bond','Chemistry','Covalent bond','Shared electron pair in H₂',()=>[ellipse(0,0,115,115),ellipse(65,0,115,115),text(27,45,'H',24),text(130,45,'H',24),ellipse(84,48,7,7,blue),ellipse(95,48,7,7,green),text(0,130,'Shared pair of electrons',18)]),
T('ionic','Chemistry','Ion pair','Sodium and chloride ions',()=>[ellipse(0,25,90,90,'#e6f1fb'),ellipse(140,0,140,140,'#d9f0e3'),text(24,55,'Na⁺',24),text(180,55,'Cl⁻',24),text(0,155,'Oppositely charged ions attract',18)]),
T('reaction','Chemistry','Reaction layout','Reactants, arrow and products',()=>[rect(0,0,130,72),rect(205,0,130,72),text(11,22,'Reactants',20),text(222,22,'Products',20),arrow([142,36],[193,36],blue),text(0,90,'Write balanced equation below',18)]),
T('cell','Biology','Animal cell','Schematic membrane, nucleus and cytoplasm',()=>[ellipse(0,0,240,180,'#e6f4ef',green),ellipse(80,55,70,65,'#dce8fb'),arrow([310,32],[220,35]),text(315,20,'Cell membrane',17),arrow([310,95],[145,90]),text(315,83,'Nucleus',17),arrow([310,150],[175,133]),text(315,138,'Cytoplasm',17)]),
T('food-chain','Biology','Food chain','Energy transfer between organisms',()=>[rect(0,0,105,55,'#d9f0e3'),rect(150,0,105,55),rect(300,0,105,55),text(10,15,'Producer',16),text(157,15,'Consumer',16),text(308,15,'Consumer',16),arrow([110,28],[145,28]),arrow([260,28],[295,28])]),
T('compare','English','Compare and contrast','Two overlapping editable circles',()=>[ellipse(0,0,180,180),ellipse(105,0,180,180),text(30,188,'Text A',18),text(205,188,'Text B',18),text(108,75,'Both',17)]),
T('paragraph','English','Paragraph planner','Point, evidence, explanation, link',()=>[title('PEEL paragraph'),...['Point','Evidence','Explanation','Link'].flatMap((s,i)=>[rect(0,45+i*65,350,58),text(9,53+i*65,s,18)])]),
T('timeline','English','Timeline','Four editable milestones',()=>[arrow([0,65],[350,65]),...Array.from({length:4},(_,i)=>[ellipse(26+i*92,59,12,12,blue),text(10+i*92,84,`Event ${i+1}`,15)]).flat()]),
];
export const symbols=['π','θ','α','β','λ','μ','Δ','±','×','÷','√','²','³','⁻¹','≤','≥','≠','≈','∞','°','Ω','∑','→','⇌','₀','₁','₂','₃','₄','₅','₆','₇','₈','₉','⁺','⁻'];
