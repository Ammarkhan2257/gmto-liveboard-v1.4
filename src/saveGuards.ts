import {sceneKey} from './onlineApi';
export function validateSaved(value:unknown,base:number):{revision:number;scene:string}{
 if(!value||typeof value!=='object')throw Error('Invalid save acknowledgement; draft retained.');
 const v=value as {revision:unknown;scene:unknown};
 if(typeof v.revision!=='number'||!Number.isSafeInteger(v.revision)||v.revision<base||typeof v.scene!=='string')throw Error('Invalid save acknowledgement; draft retained.');
 const scene=JSON.parse(v.scene);if(!scene||scene.type!=='excalidraw'||!Array.isArray(scene.elements)||!scene.files||typeof scene.files!=='object'||Array.isArray(scene.files)||!scene.appState||typeof scene.appState!=='object'||Array.isArray(scene.appState))throw Error('Invalid saved scene; draft retained.');
 return {revision:v.revision,scene:v.scene};
}
export function saveOutcome(draft:string,submitted:string,saved:string){const localChanged=sceneKey(draft)!==sceneKey(submitted),merged=sceneKey(saved)!==sceneKey(submitted);return localChanged?(merged?'conflict':'continue'):(merged?'install':'saved');}
