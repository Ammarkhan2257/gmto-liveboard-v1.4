import {quickPen,quickMarker,validColour} from './toolPresets';
import {colourList,slotWidths,slotWidth} from './toolbarRuntime';
export type ToolbarSettings={pen:string[];marker:string[];recent:string[];personal:string[];penWidths:number[];markerWidths:number[];native:boolean;continuous:boolean;note:string;layout:'landscape'|'portrait'|'square'};
export const settingsKey='gmto.liveboard.toolbar-settings.v20';
export const noteColours=['#fff38a','#fbcfe8','#bae6fd','#d9f99d','#e5e7eb'];
export const layouts={landscape:[640,360],portrait:[420,594],square:[480,480]} as const;
export function defaultSettings():ToolbarSettings{return {pen:[...quickPen],marker:[...quickMarker],recent:[],personal:[],penWidths:[2,2,2,2,2],markerWidths:[8,8,8,8,8],native:true,continuous:false,note:noteColours[0],layout:'landscape'}}
export function normalizeSettings(raw:unknown):ToolbarSettings{const d=defaultSettings();if(!raw||typeof raw!=='object')return d;const x=raw as Partial<ToolbarSettings>;for(const k of ['pen','marker'] as const){const list=x[k];if(Array.isArray(list))d[k]=d[k].map((v,i)=>validColour(list[i])?list[i].toLowerCase():v)}if(Array.isArray(x.recent))d.recent=[...new Set(x.recent.filter(validColour).map(c=>c.toLowerCase()))].slice(0,8);d.personal=colourList(x.personal);d.penWidths=slotWidths(x.penWidths,2);d.markerWidths=slotWidths(x.markerWidths,8);if(typeof x.native==='boolean')d.native=x.native;if(typeof x.continuous==='boolean')d.continuous=x.continuous;if(validColour(x.note))d.note=x.note.toLowerCase();if(x.layout==='landscape'||x.layout==='portrait'||x.layout==='square')d.layout=x.layout;return d}
export function updateSettings(s:ToolbarSettings,delta:Partial<ToolbarSettings>):ToolbarSettings{return normalizeSettings({...s,...delta})}
export function setQuick(s:ToolbarSettings,k:'pen'|'marker',i:number,c:string):ToolbarSettings{if(!Number.isInteger(i)||i<0||i>4||!validColour(c))return normalizeSettings(s);const a=[...s[k]];a[i]=c;return updateSettings(s,{[k]:a})}
export function remember(s:ToolbarSettings,c:string):ToolbarSettings{return validColour(c)?updateSettings(s,{recent:[c,...s.recent]}):normalizeSettings(s)}
export function readSettings(storage?:Pick<Storage,'getItem'>){try{return normalizeSettings(JSON.parse(storage?.getItem(settingsKey)??'null'))}catch{return defaultSettings()}}
export function writeSettings(storage:Pick<Storage,'setItem'>|undefined,s:ToolbarSettings){try{if(!storage)return false;storage.setItem(settingsKey,JSON.stringify(normalizeSettings(s)));return true}catch{return false}}

export function setSlotWidth(s:ToolbarSettings,k:'pen'|'marker',i:number,width:number):ToolbarSettings{const field=k==='pen'?'penWidths':'markerWidths';return updateSettings(s,{[field]:slotWidth(s[field],i,width)});}
export function addPersonal(s:ToolbarSettings,c:string):ToolbarSettings{return validColour(c)?updateSettings(s,{personal:[c,...s.personal]}):normalizeSettings(s)}
export function removePersonal(s:ToolbarSettings,c:string):ToolbarSettings{return updateSettings(s,{personal:s.personal.filter(v=>v!==c.toLowerCase())})}
