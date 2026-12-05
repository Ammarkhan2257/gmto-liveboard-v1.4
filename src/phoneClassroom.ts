import type {Viewport} from './BoardNavigation';
import type {PresenceView} from './boardPresence';
export const phoneClassroomQuery='(max-width: 600px), (max-width: 1000px) and (max-height: 500px) and (orientation: landscape) and (pointer: coarse)';
// Presence reports the presenter's viewport in scene units at its observed zoom.
// Recover its screen dimensions, then fit those dimensions to the phone at the
// current moderation zoom. Never enlarge beyond the presenter's requested zoom.
export function phonePresenterViewport(session:Viewport, view:PresenceView|undefined, width:number,height:number,fit:boolean):Viewport{
 if(!fit||!view||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return session;
 const w=(view.bounds[2]-view.bounds[0])*view.zoom,h=(view.bounds[3]-view.bounds[1])*view.zoom;
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return session;
 const ratio=Math.min(1,Math.max(1,width-16)/w,Math.max(1,height-16)/h);
 return {...session,zoom:Math.min(session.zoom,Math.max(.1,session.zoom*ratio))};
}
export function recoveryAction(status:string,dirty:boolean,blocked:boolean,online:boolean):'offline'|'retry'|'export'|null{
 if(blocked)return dirty?'export':null;
 if(!online)return 'offline';
 if(/connection|unavailable|retrying/i.test(status))return 'retry';
 return null;
}
