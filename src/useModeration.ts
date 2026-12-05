import {useEffect,useRef,useState} from 'react';
import {CaptureUpdateAction} from '@excalidraw/excalidraw';
import type {BoardAPI} from './TeachingTools';
import {api} from './onlineApi';
import {sceneCenter,centeredScroll,validViewport} from './BoardNavigation';
import type {Viewport} from './BoardNavigation';
import {liveLaser,laserPayload,validLaser} from './laserState';
import type {LaserPoint} from './laserState';
import type {Participant} from './boardPresence';
import {phoneClassroomQuery,phonePresenterViewport} from './phoneClassroom';
type Session=Viewport&{owner:number;page:number;lease?:string;delegated?:boolean;laser?:LaserPoint|null};
type Reply={session:Session|null};
export function useModeration({lesson,user,staff,page,editor,onPage,participants=[]}:{lesson:number;user:number;staff:boolean;page:number;editor:BoardAPI|null;onPage:(id:number)=>void;participants?:Participant[]}){
 const [session,setSession]=useState<Session|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[followOverride,setFollowOverride]=useState<boolean|null>(null);
 const [phoneFit,setPhoneFit]=useState(true);const fitRef=useRef(phoneFit);fitRef.current=phoneFit;
 const current=useRef({page,editor,onPage,participants});current.current={page,editor,onPage,participants};const lease=useRef<string|null>(null),ref=useRef<Session|null>(null),generation=useRef(0),received=useRef(0),pending=useRef(false),sequence=useRef(0);const path=`/lessons/${lesson}/moderation`;const laser=useRef<{point:LaserPoint|null;at:number;page:number}>({point:null,at:0,page:0});
 function setLaserPoint(point:LaserPoint|null){laser.current={point:validLaser(point)?point:null,at:Date.now(),page:current.current.page};}
 function getRemoteLaser(){const s=ref.current;return s&&s.owner!==user&&s.page===current.current.page&&Date.now()-received.current<4000&&validLaser(s.laser)?s.laser:null;}
 function accept(s:Session|null){if(ref.current?.owner!==s?.owner||ref.current?.delegated!==s?.delegated){setFollowOverride(null);setLaserPoint(null);}ref.current=s;received.current=Date.now();lease.current=s?.owner===user&&typeof s.lease==='string'?s.lease:null;setSession(s);}
 async function command(body:unknown){const g=generation.current;if(pending.current)return;pending.current=true;sequence.current++;setBusy(true);try{const r=await api<Reply>(path,body);if(g!==generation.current)return;accept(r.session);setError('');}catch(e){if(g===generation.current)setError(String(e));}finally{pending.current=false;if(g===generation.current)setBusy(false)}}
 async function start(){const c=current.current;if(!staff||!c.editor||!c.page)return;await command({action:'start',page:c.page,...sceneCenter(c.editor.getAppState())});}
 async function delegate(p:Participant){const v=p.view;if(!staff||p.role!=='student'||!v)return;await command({action:'delegate',target:p.id,page:v.page,x:(v.bounds[0]+v.bounds[2])/2,y:(v.bounds[1]+v.bounds[3])/2,zoom:v.zoom});}
 async function stop(){if(lease.current)await command({action:'stop',lease:lease.current});else if(staff)await command({action:'revoke'});}
 useEffect(()=>{const g=++generation.current;let running=false;lease.current=null;setLaserPoint(null);ref.current=null;setSession(null);setError('');setFollowOverride(null);async function tick(){if(running||pending.current)return;running=true;const seq=sequence.current;try{const c=current.current;const token=lease.current;const result=token&&c.editor&&c.page?await api<Reply>(path,{action:'update',lease:token,page:c.page,...sceneCenter(c.editor.getAppState()),...laserPayload(laser.current.page===c.page?liveLaser(laser.current.point,laser.current.at,Date.now()):null)}):await api<Reply>(path);if(g!==generation.current||pending.current||seq!==sequence.current)return;accept(result.session);setError('');}catch(e){if(g!==generation.current||pending.current||seq!==sequence.current)return;lease.current=null;if(Date.now()-received.current>12000)accept(null);setError('Moderation unavailable; local board remains usable.');}finally{running=false;}}void tick();const t=setInterval(()=>void tick(),1800);return()=>{generation.current++;clearInterval(t);const token=lease.current;lease.current=null;if(token)void api(path,{action:'stop',lease:token}).catch(()=>{});};},[lesson,user]);
 const following=!!session&&session.owner!==user&&(followOverride??(!staff||!!session.delegated));
 useEffect(()=>{if(!following)return;const t=setInterval(()=>{const s=ref.current,c=current.current;if(!s||Date.now()-received.current>12000||!validViewport(s))return;if(c.page!==s.page){c.onPage(s.page);return;}if(!c.editor)return;const a=c.editor.getAppState();if(a.isLoading)return;const phone=window.matchMedia(phoneClassroomQuery).matches;const peer=phone&&fitRef.current?c.participants.find(p=>p.id===s.owner&&p.view?.page===s.page)?.view:undefined;const target=phonePresenterViewport(s,peer,a.width,a.height,phone&&fitRef.current);const v=sceneCenter(a);if(Math.abs(v.x-target.x)<.5&&Math.abs(v.y-target.y)<.5&&Math.abs(v.zoom-target.zoom)<.001)return;c.editor.updateScene({appState:{...centeredScroll(target,a.width,a.height),zoom:{value:target.zoom} as typeof a.zoom},captureUpdate:CaptureUpdateAction.NEVER});},120);return()=>clearInterval(t)},[following,lesson]);
 return {phoneFit,setPhoneFit,presenterId:session?.owner??null,following,active:!!session&&session.owner===user&&!!lease.current,other:!!session&&session.owner!==user,error,busy,start,stop,delegate,setLaserPoint,getRemoteLaser,follow:()=>setFollowOverride(true),unfollow:()=>setFollowOverride(false)};
}
