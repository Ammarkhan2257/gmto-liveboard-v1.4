# GMTO LiveBoard v2.9.5 — Menu consolidation

Incremental frontend patch for v2.9.3 + v2.9.4. Copy the three files under `src` over the existing files. Do not delete the project, reinstall dependencies, or modify the backend/database. Back up these three files outside the project first. Stop Vite before copying. Keep Laravel and realtime running.

PowerShell from frontend folder:

```
npm run build -- --config vite.online.config.ts
npm run dev -- --config vite.online.config.ts
```

Open http://localhost:5173/?online=1, hard refresh. Use a fictional test board, not a live student lesson.

- Check the old engine hamburger is no longer visible in the online editor. The offline practice workspace is intentionally unaffected. This is scoped CSS suppression of the engine menu trigger, not an authorization boundary or removal of Excalidraw attribution from source.
- Board: check background and export side menus, selected background, custom color, settings; export PDF, PNG and JSON draft. PNG uses the existing engine export helper; real export not tested here.
- Edit: duplicate/delete/arrange disabled without safe selection; test each on disposable independent objects, confirm deletion, check protected/bound objects cannot be changed by these menu actions. Undo/redo are shortcut reminders, not new clickable controls.
- View: grid, minimap, timer, focus and fullscreen. Help: shortcut reference. Insert: PDF, image, library, sections, notes, geometry.
- Verify small window uses inline submenu, Esc/outside closes, save/reload and collaboration still work.

Verification: global TypeScript compiler against uploaded dependency declarations passed. 10 checks passed in Chromium React harness with mocked editor API and mock native trigger. Actual Windows build, actual native engine UI, file exports and authenticated save/sync are pending local acceptance. No new dependencies. Restore three backed-up files if needed.
