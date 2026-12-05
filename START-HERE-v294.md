GMTO LiveBoard v2.9.4 — Menu visual update
Requires the working v2.9.3 Combined Clean Frontend. This is a copy-and-replace patch, not a full frontend or a new installation.

1. Export any unsaved draft. Stop Vite. Back up the three existing files listed below.
2. Extract this ZIP and copy src into C:\Users\engr2\Music\gmto-liveboard-v1.4. Replace the three files. Do not delete any other source, node_modules, public assets, backend, realtime, database, or environment files.
3. In the frontend PowerShell: npm run build -- --config vite.online.config.ts
4. If successful: npm run dev -- --config vite.online.config.ts
5. Open http://localhost:5173/?online=1 and hard refresh. Keep backend and realtime running.

Changes: icon-aligned Board/Edit/View/Help/Insert menus, anchored compact panels, grouped sections, accessible keyboard focus, expandable background options, descriptive Insert actions, and existing classroom dock actions accessible from View. The header version label is updated. Original icon paths and resource library unchanged.

Tests: full frontend TypeScript app type-check passed with local compiler and uploaded dependencies; nine browser-harness checks passed (mock editor and callbacks, not live server). Actual Windows Vite build and end-to-end behavior still require user testing. Undo/redo in Edit are shortcut references, not newly implemented menu actions. Board history, cloud services, board-specific sharing, comments and attachments are not newly implemented. No backend or database modifications.

Rollback: restore the three original files from your backup and restart Vite.
