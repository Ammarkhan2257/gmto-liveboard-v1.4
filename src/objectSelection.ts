export type SelectionObject={id:string;type:string;locked:boolean;isDeleted:boolean;groupIds:readonly string[];x:number;y:number;width:number;height:number;angle:number;strokeWidth:number;containerId?:string|null;points?:readonly (readonly number[])[]};
export function hitObject(e:SelectionObject,x:number,y:number,tolerance:number):boolean {
 const cx=e.x+e.width/2,cy=e.y+e.height/2,c=Math.cos(e.angle),s=Math.sin(e.angle),dx=x-cx,dy=y-cy;
 const px=dx*c+dy*s+e.width/2,py=-dx*s+dy*c+e.height/2;
 const t=tolerance+Math.max(0,e.strokeWidth)/2;
 if(['line','arrow','freedraw'].includes(e.type)&&e.points?.length){
  for(let i=0;i<e.points.length;i++){const a=e.points[Math.max(0,i-1)],b=e.points[i],vx=b[0]-a[0],vy=b[1]-a[1],len=vx*vx+vy*vy,k=len?Math.max(0,Math.min(1,((px-a[0])*vx+(py-a[1])*vy)/len)):0;if(Math.hypot(px-a[0]-k*vx,py-a[1]-k*vy)<=t)return true;}
  return false;
 }
 if(e.type==='ellipse'){return (px-e.width/2)**2/(Math.max(e.width/2+t,1)**2)+(py-e.height/2)**2/(Math.max(e.height/2+t,1)**2)<=1;}
 if(e.type==='diamond'){return Math.abs(px-e.width/2)/Math.max(e.width/2+t,1)+Math.abs(py-e.height/2)/Math.max(e.height/2+t,1)<=1;}
 return px>=-t&&px<=e.width+t&&py>=-t&&py<=e.height+t;
}
// Lock groups and their bound text together, but do not propagate to connected arrows.
export function lockClosure(all:readonly SelectionObject[],ids:readonly string[]):Set<string>{
 const active=all.filter(e=>!e.isDeleted),result=new Set(ids.filter(id=>active.some(e=>e.id===id)));let changed=true;
 while(changed){changed=false;const groups=new Set(active.filter(e=>result.has(e.id)).flatMap(e=>[...e.groupIds]));for(const e of active){if(result.has(e.id))continue;if(e.groupIds.some(g=>groups.has(g))||(e.containerId&&result.has(e.containerId))||active.some(t=>result.has(t.id)&&t.containerId===e.id)){result.add(e.id);changed=true;}}}
 return result;
}
export function toggleIds(previous:readonly string[],ids:readonly string[],add:boolean):string[]{if(!add)return [...new Set(ids)];const next=new Set(previous),remove=ids.every(id=>next.has(id));for(const id of ids){if(remove)next.delete(id);else next.add(id);}return [...next];}
export function splitSelection(all:readonly SelectionObject[],native:Readonly<Record<string,boolean>>,protectedIds:readonly string[]){const extra=new Set(protectedIds);return all.filter(e=>!e.isDeleted&&(e.locked?extra.has(e.id):!!native[e.id]));}
