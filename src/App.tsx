import { memo, useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import { Excalidraw, serializeAsJSON } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';
import { loadWorkspace, newPage, saveWorkspace, withScene } from './workspace';
import type { Page, Workspace } from './workspace';
import { TeachingTools, download } from './TeachingTools';
import type { BoardAPI } from './TeachingTools';
import { validWorkspace, appendBackup, moveActivePage } from './workspace';
import './App.css';
import OnlineApp from './OnlineApp';

type EditorProps = ComponentProps<typeof Excalidraw>;
type Change = NonNullable<EditorProps['onChange']>;
type SceneArgs = Parameters<Change>;
type SaveStatus = 'Ready' | 'Savingâ€¦' | 'Saved on this device' | 'Save failed â€” export backup';

const PageEditor = memo(function PageEditor({ page, onScene, busy }: { page: Page; onScene: (id: string, args: SceneArgs) => void; busy: boolean }) {
  // A page is mounted once; its initial scene must not change during editing.
  const [initial] = useState<EditorProps['initialData']>(() => page.scene ? {...JSON.parse(page.scene),scrollToContent:true} : undefined);
  const change: Change = useCallback((elements, state, files) => onScene(page.id, [elements, state, files]), [page.id, onScene]);
  const [api,setAPI] = useState<BoardAPI|null>(null);
  const receiveAPI=useCallback((instance:BoardAPI)=>queueMicrotask(()=>setAPI(instance)),[]);
  return <div className="teaching-editor"><TeachingTools api={api} title={page.title} disabled={busy}/><div className="native-canvas" aria-busy={busy}><Excalidraw initialData={initial} onChange={change} excalidrawAPI={receiveAPI} aiEnabled={false} validateEmbeddable={()=>false}/>{busy&&<div className="canvas-busy" aria-hidden="true"/>}</div></div>;
});

function App() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loadError, setLoadError] = useState('');
  const [status, setStatus] = useState<SaveStatus>('Ready');
  const [collapsed, setCollapsed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [documentMessage,setDocumentMessage]=useState('');
  const pdfRef=useRef<HTMLInputElement>(null);
  const current = useRef<Workspace | null>(null);
  const pending = useRef<{ id: string; args: SceneArgs } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const generation = useRef(0);
  const committed = useRef(0);
  const busyRef = useRef(false);
  const writeError = useRef(false);

  useEffect(() => {
    let alive = true;
    loadWorkspace().then(w => { if (alive) { current.current = w; setWorkspace(w); } })
      .catch(e => { if (alive) setLoadError(String(e)); });
    return () => { alive = false; };
  }, []);

  const flush = useCallback((): Workspace | null => {
    clearTimeout(timer.current);
    timer.current = undefined;
    const p = pending.current;
    const w = current.current;
    if (!p || !w) return w;
    // Use the official format so embedded image files are retained.
    const scene = serializeAsJSON(...p.args, 'local');
    pending.current = null;
    if (w.pages.find(page => page.id === p.id)?.scene !== scene) {
      current.current = withScene(w, p.id, scene);
    }
    return current.current;
  }, []);

  const persist = useCallback(async (w: Workspace) => {
    const revision = generation.current;
    setStatus('Savingâ€¦');
    const task = queue.current.catch(() => undefined).then(() => saveWorkspace(w));
    queue.current = task;
    try {
      await task;
      committed.current = Math.max(committed.current, revision);
      writeError.current = false;
      if (generation.current === revision) setStatus('Saved on this device');
      return true;
    } catch (e) {
      console.error('GMTO save failed', e);
      writeError.current = true;
      setStatus('Save failed â€” export backup');
      return false;
    }
  }, []);

  const saveNow = useCallback(async () => {
    try { const w = flush(); return w ? await persist(w) : false; }
    catch (e) { console.error(e); writeError.current = true; setStatus('Save failed â€” export backup'); return false; }
  }, [flush, persist]);

  const onScene = useCallback((id: string, args: SceneArgs) => {
    if (current.current?.activeId !== id) return;
    pending.current = { id, args };
    generation.current++;
    setStatus('Savingâ€¦');
    // A bounded interval prevents continuous drawing from starving the save.
    if (timer.current === undefined) timer.current = setTimeout(() => {
      timer.current = undefined;
      void saveNow();
    }, 600);
  }, [saveNow]);

  useEffect(() => {
    const onHidden = () => { if (document.visibilityState === 'hidden' && pending.current) void saveNow(); };
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (generation.current !== committed.current || writeError.current) { event.preventDefault(); event.returnValue = ''; }
    };
    document.addEventListener('visibilitychange', onHidden);
    window.addEventListener('beforeunload', beforeUnload);
    return () => { document.removeEventListener('visibilitychange', onHidden); window.removeEventListener('beforeunload', beforeUnload); clearTimeout(timer.current); };
  }, [saveNow]);

  // Save before switching pages. If changes arrive during the write, save again.
  async function changeWorkspace(transform: (w: Workspace) => Workspace) {
    if (busyRef.current || !current.current) return;
    busyRef.current = true; setBusy(true);
    try {
      while (true) {
        const rev = generation.current;
        const ok = await saveNow();
        if (!ok) return;
        if (rev === generation.current) break;
      }
      const original = current.current!;
      const next = transform(original);
      if (next === original) return;
      generation.current++;
      current.current = next;
      // Switch immediately after taking a snapshot. Subsequent editor events
      // can now only update the selected page, not the previous page.
      setWorkspace(next);
      await persist(next);
    } finally { busyRef.current = false; setBusy(false); }
  }

  function addPage() {
    void changeWorkspace(w => {
      if (w.pages.length >= 200) { alert('This local test supports up to 200 pages.'); return w; }
      const page = newPage(`Page ${w.pages.length + 1}`);
      return { ...w, activeId: page.id, pages: [...w.pages, page] };
    });
  }
  function renamePage(page: Page) {
    const title = prompt('Page name', page.title)?.trim().slice(0, 100);
    if (!title) return;
    void changeWorkspace(w => ({ ...w, pages: w.pages.map(p => p.id === page.id ? { ...p, title } : p) }));
  }
  function duplicatePage(page: Page) {
    void changeWorkspace(w => {
      if (w.pages.length >= 200) return w;
      const original = w.pages.find(p => p.id === page.id)!;
      const copy = { ...newPage(`${original.title} copy`.slice(0, 100)), scene: original.scene };
      const pages = [...w.pages]; pages.splice(pages.findIndex(p => p.id === page.id) + 1, 0, copy);
      return { ...w, pages, activeId: copy.id };
    });
  }
  function deletePage(page: Page) {
    if (!confirm(`Delete ${page.title}? Export a backup first if needed.`)) return;
    void changeWorkspace(w => {
      if (w.pages.length === 1) return w;
      const index = w.pages.findIndex(p => p.id === page.id);
      const pages = w.pages.filter(p => p.id !== page.id);
      return { ...w, pages, activeId: w.activeId === page.id ? pages[Math.max(0, index - 1)].id : w.activeId };
    });
  }
  function movePage(delta: -1|1) {
    void changeWorkspace(w => moveActivePage(w,delta));
  }
  const importRef = useRef<HTMLInputElement>(null);
  async function importBackup(file: File) {
    try {
      if (file.size>30*1024*1024) throw new Error('Backup exceeds 30 MB local import limit.');
      const data: unknown=JSON.parse(await file.text());
      if(!validWorkspace(data)) throw new Error('Not a valid GMTO workspace backup.');
      // Import only personally generated backups, as additional pages, never overwrite the workspace.
      if(!confirm(`Append ${data.pages.length} pages from this trusted GMTO backup? Existing pages will remain.`))return;
      await changeWorkspace(w=>appendBackup(w,data));
    }catch(e){alert(`Import failed: ${String(e)}`);}
  }
  async function importDocument(file:File) {
    if(busyRef.current||!current.current)return;
    busyRef.current=true;setBusy(true);setDocumentMessage('Opening local PDFâ€¦');
    try {
      const {importPdf}=await import('./documents');
      const pages=await importPdf(file,200-current.current.pages.length,setDocumentMessage);
      if(!pages.length){setDocumentMessage('PDF import cancelled.');return;}
      const old=flush();if(!old)throw new Error('Workspace unavailable.');
      if(old.pages.length+pages.length>200)throw new Error('Workspace page limit reached.');
      if(!await persist(old))throw new Error('Existing workspace could not be saved; import stopped.');
      // Flush again in case editor events arrived while saving; no event-loop gap before updating active ID.
      const latest=flush()!;
      const next={...latest,pages:[...latest.pages,...pages],activeId:pages[0].id};
      generation.current++;current.current=next;setWorkspace(next);
      const saved=await persist(next);
      setDocumentMessage(saved?`Imported ${pages.length} locked worksheet page(s). Draw over them and keep the original PDF separately.`:'Imported into memory, but saving failed. Export a workspace backup now.');
    }catch(e){setDocumentMessage(`PDF import failed: ${e instanceof Error?e.message:String(e)}`);}
    finally{busyRef.current=false;setBusy(false);}
  }
  async function exportDocument(all:boolean) {
    if(busyRef.current||!current.current)return;
    busyRef.current=true;setBusy(true);setDocumentMessage('Preparing PDF exportâ€¦');
    try{
      const w=flush()!;const snapshot=all?w.pages:w.pages.filter(p=>p.id===w.activeId);
      const {exportPdf}=await import('./documents');
      const blob=await exportPdf(snapshot,setDocumentMessage);
      download(blob,all?'gmto-lesson.pdf':'gmto-board-page.pdf');setDocumentMessage('PDF export prepared. Annotations remain editable in the workspace.');
    }catch(e){setDocumentMessage(`PDF export failed: ${e instanceof Error?e.message:String(e)}`);}
    finally{busyRef.current=false;setBusy(false);}
  }
  function backup() {
    try {
      const w = flush(); if (!w) return;
      const url = URL.createObjectURL(new Blob([JSON.stringify(w)], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = `gmto-workspace-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      void persist(w);
    } catch (e) { console.error(e); alert('Could not export the workspace. Try Excalidrawâ€™s own file export.'); }
  }
  const page = workspace?.pages.find(p => p.id === workspace.activeId);
  return <main className="liveboard">
    <header className="board-header">
      <div className="brand"><div className="brand-logo">G</div><div><h1>GMTO LiveBoard</h1><p>Teaching workspace Â· v1.4 Step 2E</p></div></div>
      <div className="header-actions"><span className={'board-status '+ (status.startsWith('Save failed') ? 'error' : '')} role="status">{status}</span><button disabled={!workspace || busy} onClick={() => void saveNow()}>Save now</button><button disabled={!workspace || busy} onClick={backup}>Backup all pages</button><button disabled={!workspace || busy} onClick={()=>importRef.current?.click()}>Import backup</button><input ref={importRef} type="file" accept=".json,application/json" hidden onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void importBackup(f);}}/></div>
    </header>
    {loadError ? <section className="load-panel" role="alert"><h2>Workspace could not load</h2><p>{loadError}</p><p>No saved data has been overwritten.</p><button onClick={() => location.reload()}>Retry</button></section> : !workspace || !page ? <div className="load-panel">Loading local workspaceâ€¦</div> :
    <div className="work-area">
      <aside className={'board-sidebar '+(collapsed?'collapsed':'')} aria-label="Workspace pages">
        <div className="sidebar-top"><button className="toggle" onClick={()=>setCollapsed(!collapsed)} aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} aria-expanded={!collapsed}>{collapsed?'â€º':'â€¹'}</button>{!collapsed && <span>WORKSPACE</span>}</div>
        {!collapsed && <><div className="room-label"><strong>Practice classroom</strong><small>Local development only</small></div><div className="pages-heading"><strong>Pages</strong><button onClick={addPage} disabled={busy || workspace.pages.length>=200} aria-label="Add page">+</button></div>
        <div className="page-list">{workspace.pages.map((p,i)=><button className={'page-button '+(p.id===page.id?'selected':'')} key={p.id} disabled={busy} aria-current={p.id===page.id?'page':undefined} onClick={()=>void changeWorkspace(w=>w.activeId===p.id?w:{...w,activeId:p.id})}><span className="page-number">{i+1}</span><span>{p.title}</span></button>)}</div>
        <div className="page-actions"><button disabled={busy} onClick={()=>renamePage(page)}>Rename</button><button disabled={busy} onClick={()=>duplicatePage(page)}>Duplicate</button><button disabled={busy || workspace.pages.length===1} onClick={()=>deletePage(page)}>Delete page</button></div><div className="page-order"><button disabled={busy || workspace.pages[0].id===page.id} onClick={()=>movePage(-1)}>â†‘ Move up</button><button disabled={busy || workspace.pages[workspace.pages.length-1].id===page.id} onClick={()=>movePage(1)}>â†“ Move down</button></div><p className="storage-note">Browser storage only. Use one tab and fictional data. Keep backups.</p></>}
      </aside>
      <section className="board-main"><div className="page-heading"><strong>{page.title}</strong><span>{workspace.pages.findIndex(p=>p.id===page.id)+1} of {workspace.pages.length} Â· Local workspace</span></div><div className="document-tools"><strong>DOCUMENTS</strong><button disabled={busy} onClick={()=>pdfRef.current?.click()}>Import PDF</button><input ref={pdfRef} type="file" accept=".pdf,application/pdf" hidden onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void importDocument(f);}}/><button disabled={busy} onClick={()=>void exportDocument(false)}>Export page PDF</button><button disabled={busy} onClick={()=>void exportDocument(true)}>Export lesson PDF</button>{documentMessage&&<span role="status">{documentMessage}</span>}</div><div className="board-canvas"><PageEditor key={page.id} page={page} onScene={onScene} busy={busy}/></div></section>
    </div>}
  </main>;
}
export default function Root(){return new URLSearchParams(location.search).get('online')==='1'?<OnlineApp/>:<App/>;}
