/** Registered board deep links only. Never carry guest, invitation or page state across tabs. */
export function boardTabHref(id:number,pathname:string):string {
 if(!Number.isSafeInteger(id)||id<=0)throw Error('Invalid board ID');
 const path=pathname.startsWith('/')&&!pathname.startsWith('//')&&!/[?#\\]/.test(pathname)?pathname:'/';
 return path+'?'+new URLSearchParams({online:'1',board:String(id)}).toString();
}
/** Retries are bounded; the existing operation ID is retained by the caller. */
export function retryDelay(failures:number):number {return Math.min(15000,1800*2**Math.min(4,Math.max(0,failures-1)));}
export function shouldRunSync(online:boolean,now:number,nextAttempt:number):boolean{return online&&now>=nextAttempt;}
