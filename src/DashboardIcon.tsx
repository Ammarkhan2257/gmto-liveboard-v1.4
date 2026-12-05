import {GmtoIcon} from './GmtoIcon';
import type {GmtoIconName} from './gmtoIconPathsV2937';
const names={home:'home',grid:'dashboardGrid',archive:'archive',folder:'folder',users:'users',menu:'menu',chevron:'chevron',right:'right',settings:'gear',plus:'plus',search:'search',list:'list',more:'more'} as const satisfies Record<string,GmtoIconName>;
export function DashboardIcon({name}:{name:keyof typeof names}){return <GmtoIcon name={names[name]} size={18} className="gm-dash-icon"/>;}
