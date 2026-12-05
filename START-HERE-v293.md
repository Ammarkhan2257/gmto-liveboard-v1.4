# GMTO LiveBoard v2.9.3 — Combined frontend update

Status: integration candidate for the uploaded v2.9.2 project. This is not a separate frontend. No backend, database, realtime service, or dependencies have been modified. All 44 catalogue resources, original icon paths and existing whiteboard functionality are retained in source.

## Before copying

Use a fictional test board. Save and export any draft first. Close board browser tabs. Stop only Vite with Ctrl+C. Keep the PHP and realtime services running. Make a backup of the current source/configuration outside the project. Do not delete the old project folder or its node_modules or public PDF assets.

In PowerShell:

```powershell
cd "$HOME\Music\gmto-liveboard-v1.4"
$backup = Join-Path (Split-Path -Parent (Get-Location).Path) ("GMTO-Frontend-Backup-" + (Get-Date -Format yyyyMMdd-HHmmss))
New-Item -ItemType Directory -Path $backup | Out-Null
Copy-Item -Path .\src,.\tsconfig*.json,.\package*.json,.\vite*.ts,.\index.html -Destination $backup -Recurse
Write-Host $backup
```

## Copy and replace

Extract this ZIP to Downloads. Open the extracted folder, select its contents, copy, and paste into `C:\Users\engr2\Music\gmto-liveboard-v1.4`. Select **Replace the files in the destination**. Do not nest the extracted folder inside the project. This package intentionally excludes node_modules, dist, previous overlays, rollback folders, live backend and realtime code. Existing public PDF assets stay on your machine. For a fresh folder, run `npm ci` and `node scripts/prepare-pdf-assets.mjs` to recreate those assets. Do not overwrite or copy any backend folder.

## Build and start

```powershell
cd "$HOME\Music\gmto-liveboard-v1.4"
npm run build
```

Stop if the build returns an error; keep the backup and send the terminal output. After a successful build, run:

```powershell
npm run dev -- --config vite.online.config.ts
```

Open `http://localhost:5173/` and use the existing online mode. Make sure PHP remains on port 8000 and realtime stays connected. A successful build alone does not prove server persistence.

## New UI and feature acceptance

1. Open library. It floats over the canvas (default 850px wide, capped at 45% of available canvas height, responsive). Check all 44 resource cards and original previews.
2. Drag via the grip, resize via lower-right corner, minimize/restore and expand/restore. Canvas should not resize as panel opens. Insert button remains visible at desktop sizes. Small layouts scroll within the panel.
3. Pin the library and insert a resource: it stays open. Unpin and insert: it closes. Favourites, recent, search, graph builder, notation and exports still work.
4. Select a newly inserted grid. The toolbar uses one row with scroll overflow and a permanent More button. Check it stays outside selection where space allows. Large/full-canvas selection falls back to a toolbar at the top of the canvas, which may overlap content. Dock preference is distinct from the existing pin/lock button.
5. More: check existing formatting/opacity/export/duplicate/delete actions. Test group and ungroup, layering on an independent selection, and alignment of independent objects. Locked, bound, framed and partial group selections intentionally restrict these actions. Confirm locked content cannot be accidentally deleted.
6. Select a series or parallel circuit, click Customize, choose a component and label/value, insert. The 12 common school-level symbols are native editable elements. Components are placed beside existing content; move them into the circuit and connect using the existing line tool. No circuit simulation or automatic wire snapping yet.
7. Select a Biology resource, choose a structure (nucleus, mitochondrion, chloroplast, vacuole or ribosome), add it, and move it into the diagram. Use Customize > Add label or Blank answer. Repeat with maths/geometry, chemistry and English. Label targets are approximate anchors on the selection bounds; labels are independent editable elements, not automatically bound to moving diagrams.
8. Maths: add coordinate axes with a chosen range, a point, or a graph from the four existing function families. Graph insertion produces a new editable static graph; it does not recalculate an already-inserted graph. Geometry adds point/vertex and angle markers; chemistry adds electrons; English adds text and a two-column table row. Additions do not destructively replace existing resource contents.
9. Existing pre-v2.9.3 resources have no new resource metadata. Select them and choose Label / customize, then choose the subject tools manually. Newly inserted grouped resources are recognized by metadata; verify recognition after save/refresh and duplication.
10. For a practice exercise, use the library's Practice copy option before insertion to blank text labels, or add Blank answer via Customize. Original answers are not embedded in practice copy metadata. Existing visible labels elsewhere remain visible. Tutors can manually check/edit student answers; the student needs existing board edit access. This is not a secure assessment engine: restricted answer-only editing, hidden answer keys, automatic marking, private result storage, and Academic Portal integration are not implemented. Never use a real graded student assessment until server permissions are implemented and verified.
11. Draw, insert, save, refresh and reopen. Confirm every object, native text, original grouping, and metadata persists. Test undo/redo, page/PDF import and export, protected objects, minimap, focus mode and ordinary pen tools.
12. Test with two fictional tutor/student accounts in separate browsers. Confirm permissions, edits and saving remain correct; test multiple boards and reconnection. Report any warnings or regressions.

## Optional cleanup after build and acceptance

Copy-and-replace does not remove obsolete folders. The supplied Archive-Old-Files.ps1 lists only known historical patch folders/files from the uploaded project. It moves them to a separate history folder beside the frontend, never deletes them. It does not move active node_modules, public assets, dist, the separate backend or realtime services. The three unused standalone foundation files are moved only if their hashes match the uploaded copies. Old tests and overlays are kept together for reference. The script was inspected but not executed on Windows in this environment.

Stop Vite, preview:

```powershell
powershell.exe -NoProfile -File .\Archive-Old-Files.ps1
```

If the list looks right, run:

```powershell
powershell.exe -NoProfile -File .\Archive-Old-Files.ps1 -Apply
```

Type YES if you approve the listed moves. Restart Vite. If in doubt, skip cleanup; it is not required to activate this update.

## Rollback

Stop Vite; restore src and the configuration files from the backup made above. To restore exactly, move the current src folder to a separate failed-update archive before copying the backed-up src folder back (do not overlay a changed src with an older src). Restore the backed-up configs; rebuild and restart. The cleanup history remains available to move back manually. No database rollback should be needed because this package does not change the backend or schema.

## Verification record

- Source audit: 73 extra byte-identical copies in 71 identical groups outside node_modules/dist, 13 rollback directories. No identical active src files were found. The obsolete standalone TS config was replaced with the correct project reference layout; DOM.Iterable added; online Vite config included in TypeScript validation.
- 12/12 pure logic tests passed; 12/12 browser harness checks passed (actual React components and CSS, mocked Excalidraw API). Full source/config typechecking passed under TypeScript 5.8.3 against uploaded dependency declarations.
- Windows-native TypeScript 7/Rolldown packages could not run in this Linux container; actual Windows `npm run build`, real engine behavior, backend save/refresh, and live multi-user tests remain pending. See checks/ for evidence.
- No new npm dependencies. Do not delete your local node_modules or package lock to fix a build unless a specific dependency error warrants it.
