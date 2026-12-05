export type TimerState={duration:number;left:number;deadline:number|null};
export function duration(minutes:number,seconds:number){return Number.isInteger(minutes)&&minutes>=0&&minutes<=120&&Number.isInteger(seconds)&&seconds>=0&&seconds<60?minutes*60+seconds:0}
export function timerState(total=900):TimerState{const n=Number.isInteger(total)&&total>0&&total<=7259?total:900;return {duration:n,left:n,deadline:null}}
export function tick(s:TimerState,now:number):TimerState{if(s.deadline===null)return s;const left=Math.min(s.duration,Math.max(0,Math.ceil((s.deadline-now)/1000)));return left===0?{...s,left:0,deadline:null}:left===s.left?s:{...s,left}}
export function toggleTimer(s:TimerState,now:number):TimerState{const current=tick(s,now);if(current.deadline!==null)return {...current,deadline:null};const left=current.left||current.duration;return {...current,left,deadline:now+left*1000}}
export function resetTimer(s:TimerState):TimerState{return timerState(s.duration)}
export function clock(left:number){return [String(Math.floor(left/60)).padStart(2,'0'),String(left%60).padStart(2,'0')]}
export function meetingLink(input:string):string|null{try{const u=new URL(input.trim());if(u.protocol!=='https:'||u.hostname!=='teams.microsoft.com'||u.username||u.password||u.port||!/^\/(?:l\/meetup-join\/|meet\/)[^/]/.test(u.pathname))return null;return u.href}catch{return null}}
