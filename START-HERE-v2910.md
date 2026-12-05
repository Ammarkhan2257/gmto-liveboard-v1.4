# GMTO LiveBoard v2.9.10 — Board identity & presenter handoff

Incremental update for installed v2.9.9 frontend and v2.9.8/v2.9.7 registered guest/presence backend. Seven frontend and four backend files. No new dependencies, database migrations or realtime server files. Stop any local test presentations before installation; old in-memory presenter leases expire in 15 seconds. Use fictional local test boards only.

## Install
1. Save or export unsaved drafts. Stop the frontend and PHP backend (Ctrl+C; accept the terminal's batch-job termination prompt if shown). Back up the affected files or both source folders outside their active paths. Do not delete existing source folders, .env, databases, node_modules, vendor or storage.
2. Copy the CONTENTS of FRONTEND to `$HOME\Music\gmto-liveboard-v1.4`, replacing matching files. Copy the CONTENTS of BACKEND to `$HOME\Music\gmto-liveboard-v1.5-backend`, replacing matching files. Do not nest FRONTEND/BACKEND inside those folders.
3. PHP terminal:
```powershell
cd "$HOME\Music\gmto-liveboard-v1.5-backend"
php artisan route:clear
php artisan route:list --path=moderation
php artisan route:list --path=rename
```
Confirm the existing signed-in GET/POST `lb/lessons/{lesson}/moderation`, guest GET/POST `lb/guest/lessons/{lesson}/moderation`, and POST `lb/lessons/{lesson}/rename` are registered. If missing, stop and inspect the route registration. Do not rerun migrations or reinstall guest tables.
```powershell
$phpTemp = "$env:LOCALAPPDATA\GMTO\php-temp"
New-Item -ItemType Directory -Path $phpTemp -Force | Out-Null
$env:TEMP = $phpTemp
$env:TMP = $phpTemp
php artisan serve --host=127.0.0.1 --port=8000 --no-reload
```
4. Realtime terminal: leave the service running; if stopped, start `node --env-file=.env server.mjs` from `$HOME\Music\gmto-liveboard-v1.5-realtime`.
5. Frontend terminal:
```powershell
cd "$HOME\Music\gmto-liveboard-v1.4"
npm run build -- --config vite.online.config.ts
npm run dev -- --config vite.online.config.ts
```
Only start dev after the build succeeds. Open http://localhost:5173/?online=1 and press Ctrl+Shift+R.

## Local acceptance (not yet performed)
- Staff: click the centered board title, and separately Board > Rename board. Confirm prefill, disabled unchanged/blank name, cancellation, valid change, saved title in dashboard/share and after refresh. A guest should see the same actual name within the existing ~8 second metadata polling cycle; no guest rename action. Confirm existing link, board content and viewport remain unchanged.
- With staff and a fictional guest in separate browser profiles on the same board, wait for presence and viewport to appear. Staff clicks guest avatar > Make moderator. Guest becomes presenter and can pan/zoom, staff follows. The guest's Editor/Reviewer/Reader role must remain unchanged. Use Moderation > Stop following / Follow presenter, then Take back moderation or Stop moderation. Test all three guest roles plus registered student. Confirm no unauthorized rename, save, or role management. Review server responses (403/404 on unauthorized direct requests), not just hidden controls.
- Remove guest, revoke/replace link, expire session, close board, and disconnect presenter: delegation must end. Explicit guest leave revokes session; abrupt disconnect relies on heartbeat expiry (presenter lease ~15 seconds, participant presence ~20 seconds). Verify stale update cannot restore old presenter. Verify cross-board target/page requests are rejected and concurrent staff takeover behaves as expected.
- Check two-browser scene saving, guest permissions, minimap, toolbar, PDF import, existing sharing and notification features for regression. Mobile/tablet redesign remains planned, not delivered.

## Evidence and limits
Full frontend source type-checked with available global TypeScript 5.8.3 (not the Windows-installed build toolchain); 12 isolated mocked Chromium checks and 15 pure PHP authorization checks passed; PHP lint passed for 4 changed PHP files. The browser lab mounts actual rename/modal, BoardPeople, presenter hook and dock modules with a mocked API and simulated canvas, not the complete Vite/Excalidraw/Laravel system. No live PHP application, actual database or user's computer was accessible. Actual route registration, full Windows build, guest revocation, race conditions and board title synchronization must be tested locally. Presenter transport remains authenticated polling (~1.8s), not WebSocket. The new moderator policy uses the existing cache and existing guest/presence tables. No new schema. Registered students with the same account in multiple tabs share an identity; multi-tab lease behaviour remains to be tested. Guests cannot grant presenter permissions or elevate editing role. Student moderation does not change existing save/access enforcement. Staff can revoke or reclaim at any time. The guest Reader/Reviewer dock has no laser tool; editor can use existing laser. Existing rename API reused (staff access rules remain authoritative).

Rollback: stop frontend/backend, restore the exact backed-up affected files, remove only newly added files if needed, clear route cache and restart. No database rollback or migration is needed for this incremental package.
