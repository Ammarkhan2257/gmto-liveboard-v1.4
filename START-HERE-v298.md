# GMTO LiveBoard v2.9.8 — collaboration candidate

Incremental update for v2.9.7 only. Back up the exact files listed under FRONTEND and BACKEND before replacing them; do not delete the old installation. Existing database schema, guest policy, Node realtime service and drawing synchronization protocol are unchanged. This package is built from the v2.9.7 reference code, not a new export of the installed backend. Verify on a fictional test board first.

## Changes
- Presence hook retains its last successful baseline across temporary failures and retries; toasts use a higher stacking level. Initial snapshot deliberately does not fabricate join events. Explicit guest leave revokes the existing session; the next successful tutor heartbeat detects departure. Abrupt disconnect uses the existing 20-second grace period. Events entirely between polls can still be missed.
- Existing authenticated heartbeats carry bounded page, viewport and optional pointer coordinates. Backend validates page membership, caches location for 15 seconds and only returns data for authorized present participants. Minimap draws same-page peer viewports and initials; peer avatars use deterministic palette colours (colours may repeat). Pointer overlays are sampled, not continuous.
- Find in board centers on the last known viewport on the current page only, and will not interrupt follow mode. Guest header also shows peer avatars. Reader/reviewer receive smaller role-specific toolbars and navigation. Existing server-side guest authorization and reviewer policy remain in place.
- Styled guest join button; a throttled token-validation endpoint reports only whether a password is required. No board metadata before admission. Existing password and token checks at join remain authoritative.

## Apply
1. Export any unsaved drafts. Stop Vite and PHP (Ctrl+C). Keep realtime running if already working. Back up affected files; no migration needed.
2. Copy FRONTEND contents to `$HOME\Music\gmto-liveboard-v1.4` and BACKEND contents to `$HOME\Music\gmto-liveboard-v1.5-backend`, replacing matching files. No deletion or reinstall.
3. Backend terminal:
```powershell
cd "$HOME\Music\gmto-liveboard-v1.5-backend"
php artisan route:clear
php artisan route:list --path=guest/invitation
```
Expected POST lb/guest/invitation. If missing, stop; do not rerun migration or register blindly.
```powershell
$phpTemp = "$env:LOCALAPPDATA\GMTO\php-temp"
New-Item -ItemType Directory -Path $phpTemp -Force | Out-Null
$env:TEMP = $phpTemp
$env:TMP = $phpTemp
php artisan serve --host=127.0.0.1 --port=8000 --no-reload
```
4. Frontend terminal:
```powershell
cd "$HOME\Music\gmto-liveboard-v1.4"
npm run build -- --config vite.online.config.ts
```
Only if successful:
```powershell
npm run dev -- --config vite.online.config.ts
```
5. If realtime stopped, in its own terminal:
```powershell
cd "$HOME\Music\gmto-liveboard-v1.5-realtime"
node --env-file=.env server.mjs
```
Open http://localhost:5173/?online=1 and refresh. Use the same host in both browser profiles.

## Local acceptance (not yet run)
- Tutor opens fictional board before guest joins, waits for presence to initialize; second browser joins. Check avatar, join toast within next poll (~5s, subject to network).
- Guest pans/zooms on same page; check coloured viewport in both minimaps and Find in board; move pointer and wait for a heartbeat. Verify another board/page doesn't expose positions.
- Explicit guest leave: check toast on next successful poll. Close guest window: check after ~20s grace plus polling. Verify no repeated alerts or false alerts during a short outage.
- Change guest Editor→Reviewer→Reader while connected; verify toolbar, server rejection of forbidden edits, reviewer protection, normal saves, and revocation. Test optional password on/off and invalid link.
- Test follow presenter and simultaneous edits; verify WebSocket connection indicator separately. Do not enable real student access until these pass.

## Verification limits
TypeScript full frontend check, PHP syntax, nine pure viewport validation checks and seven mocked browser presence checks pass. Actual minimap/cursor rendering with real engine, guest role switching, installed Laravel route/API integration, live authorization, save concurrency and Windows Vite build still need acceptance. No real browser-to-browser backend integration test was run here. Presence remains HTTP polling; no guest WebSocket authentication, cursor streaming, event journal or production deployment. Existing shared-IP rate limits may require review for concurrent classrooms. 

## Rollback
Stop PHP and Vite, restore the backed-up changed files, remove only the newly added RemotePointers.tsx, gmto-collaboration-v298.css and LiveBoardParticipantView.php if absent previously, run php artisan route:clear, rebuild and restart. No database rollback is needed for this patch.
