// Internal only: no controls, copy, styles, permissions or document workflow changes.
type ImageElement={id:string;type:string;isDeleted?:boolean;fileId?:string};
export function restoredImagesPresent(scene:{elements:ImageElement[];files:Record<string,unknown>},expected:readonly string[]):boolean{
 if(!expected.length)return true;
 const remaining=new Set(expected);
 for(const e of scene.elements){
  if(remaining.has(e.id)&&e.type==='image'&&!e.isDeleted&&!!e.fileId&&!!scene.files[e.fileId]){
   remaining.delete(e.id);if(!remaining.size)return true;
  }
 }
 return false;
}
export type ImportBase={page:number;rev:number;draft:string;baseScene:string};
export function unchangedImportBase(s:ImportBase&{dirty:boolean;blocked:boolean;down:boolean;editing:boolean;canEdit:boolean},base:ImportBase):boolean{
 return s.page===base.page&&s.rev===base.rev&&s.draft===base.draft&&s.baseScene===base.baseScene&&!s.dirty&&!s.blocked&&!s.down&&!s.editing&&s.canEdit;
}

// The caller maintains the raw draft and its canonical key together; never skip first load.
export function canReuseSceneKey(s:{ready:boolean;key:string;draft:string},raw:string):boolean{return s.ready&&!!s.key&&raw===s.draft;}
