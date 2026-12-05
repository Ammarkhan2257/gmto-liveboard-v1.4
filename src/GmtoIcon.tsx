import {gmtoIconPaths,type GmtoIconName} from './gmtoIconPathsV2937';
/** Decorative, accessible through the enclosing button's label. */
export function GmtoIcon({name,size=20,className=''}:{name:GmtoIconName;size?:number;className?:string}){
 return <svg className={['gm37-icon',className].filter(Boolean).join(' ')} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name==='more'?3:1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={gmtoIconPaths[name]}/></svg>;
}
