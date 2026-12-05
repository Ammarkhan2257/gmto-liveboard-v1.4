export type Page = { id: string; title: string; scene: string | null };
export type Workspace = { schema: 1; activeId: string; pages: Page[] };
export function newPage(title: string): Page {
  return { id: crypto.randomUUID(), title, scene: null };
}
export function newWorkspace(): Workspace {
  const page = newPage('Page 1');
  return { schema: 1, activeId: page.id, pages: [page] };
}
export function validWorkspace(value: unknown): value is Workspace {
  if (!value || typeof value !== 'object') return false;
  const w = value as Workspace;
  if (w.schema !== 1 || !Array.isArray(w.pages) || !w.pages.length || w.pages.length > 200) return false;
  const ids = new Set<string>();
  for (const p of w.pages) {
    if (!p || typeof p.id !== 'string' || !p.id || ids.has(p.id) || typeof p.title !== 'string' || !p.title.trim() || p.title.length > 100) return false;
    ids.add(p.id);
    if (p.scene !== null) {
      if (typeof p.scene !== 'string') return false;
      try { const s = JSON.parse(p.scene); if (s?.type !== 'excalidraw' || !Array.isArray(s.elements) || !s.appState || !s.files || typeof s.files !== 'object') return false; } catch { return false; }
    }
  }
  return ids.has(w.activeId);
}
export function withScene(w: Workspace, id: string, scene: string): Workspace {
  return { ...w, pages: w.pages.map(p => p.id === id ? { ...p, scene } : p) };
}
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('gmto-liveboard-v14-local', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('workspaces');
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Browser database is blocked. Close other LiveBoard tabs.'));
    request.onsuccess = () => resolve(request.result);
  });
}
export async function loadWorkspace(): Promise<Workspace> {
  const db = await openDB();
  try {
    const data = await new Promise<unknown>((resolve, reject) => {
      const req = db.transaction('workspaces', 'readonly').objectStore('workspaces').get('practice');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    if (data === undefined) return newWorkspace();
    if (!validWorkspace(data)) throw new Error('Saved workspace is invalid. It has not been overwritten.');
    return data;
  } finally { db.close(); }
}
export async function saveWorkspace(w: Workspace): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('workspaces', 'readwrite');
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? new Error('Save aborted'));
      tx.onerror = () => reject(tx.error ?? new Error('Save failed'));
      tx.objectStore('workspaces').put(w, 'practice');
    });
  } finally { db.close(); }
}

// Non-destructive backup recovery: new page IDs, existing pages retained.
export function appendBackup(current: Workspace, incoming: Workspace): Workspace {
  if(!validWorkspace(incoming))throw new Error('Invalid workspace backup');
  if(current.pages.length+incoming.pages.length>200)throw new Error('Import would exceed the 200-page limit.');
  const pages=incoming.pages.map(p=>({...newPage(`${p.title} (imported)`.slice(0,100)),scene:p.scene}));
  return {...current,pages:[...current.pages,...pages],activeId:pages[0].id};
}
export function moveActivePage(w: Workspace,delta: -1|1): Workspace {
  const i=w.pages.findIndex(p=>p.id===w.activeId),j=i+delta;if(i<0||j<0||j>=w.pages.length)return w;
  const pages=[...w.pages];[pages[i],pages[j]]=[pages[j],pages[i]];return {...w,pages};
}
