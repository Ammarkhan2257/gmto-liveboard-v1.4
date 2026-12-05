# GMTO LiveBoard v2.9.7 — Guest Access and Board Permissions (local candidate)

Incremental update for the v2.9.6 frontend and matching Laravel lab. Do not deploy to production or use real student records until full authorization, revocation, retention and privacy tests pass. No new npm or Composer dependencies; Node realtime source unchanged. Guest drawing uses authenticated HTTP polling, not the existing room-scoped WebSocket ticket system. The actual installed Laravel and realtime directories were not uploaded; backend implementation is based on the reference Laravel source in the uploaded frontend project and the v2.9.6 presence update. Verify schema and routes locally; do not overwrite existing backend controllers except the v2.9.6 presence controller.

## Backup before applying
Stop frontend and PHP backend with Ctrl+C. Export unsaved drafts. Back up the frontend src folder, backend source and database outside the project. For the local SQLite database, check `.env` privately for DB_CONNECTION and DB_DATABASE; while PHP is stopped, copy the actual database file (and any WAL/SHM sidecar files if present) to a separate backup directory. For MySQL use a database export. Do not share .env, keys, credentials, actual student boards or database backups here. Do not run migrate:fresh, migrate:reset, or delete any folders.

## Install
1. Copy contents of FRONTEND into `$HOME\Music\gmto-liveboard-v1.4` and replace affected files only.
2. Copy contents of BACKEND into `$HOME\Music\gmto-liveboard-v1.5-backend` and replace affected files only. Existing auth/save/moderation controllers are not replaced. The existing v296 presence controller is extended, and missing v296 route/support files are included.
3. In the backend terminal run:
   ```powershell
   cd "$HOME\Music\gmto-liveboard-v1.5-backend"
   powershell.exe -NoProfile -File .\Register-Guests-v297.ps1
   ```
   The registration script checks PHP syntax and route registration, backs up web.php if modified, then prompts for YES to apply only the new guest migration after backup. It creates three new tables (share settings, guest sessions, guest operations). No existing tables are reset or dropped. Migration failure is NOT automatically rolled back: inspect database state before retrying.
4. Start backend in the same terminal:
   ```powershell
   $phpTemp = "$env:LOCALAPPDATA\GMTO\php-temp"
   New-Item -ItemType Directory -Path $phpTemp -Force
   $env:TEMP = $phpTemp
   $env:TMP = $phpTemp
   php artisan serve --host=127.0.0.1 --port=8000 --no-reload
   ```
5. Realtime terminal, if not running:
   ```powershell
   cd "$HOME\Music\gmto-liveboard-v1.5-realtime"
   node --env-file=.env server.mjs
   ```
6. Frontend terminal:
   ```powershell
   cd "$HOME\Music\gmto-liveboard-v1.4"
   npm run build -- --config vite.online.config.ts
   npm run dev -- --config vite.online.config.ts
   ```
   Run dev only if build succeeds. Open `http://localhost:5173/?online=1`. Refresh Ctrl+Shift+R.

## Behavior
- Newly shared boards remain private until staff explicitly enable guest access. A stable, random 256-bit link can remain valid until disabled/replaced or optional expiry. Only assigned tutors/admins can manage it. Link token is encrypted at rest with the Laravel app key; hash used for lookup. Optional password is hashed. Do not change APP_KEY without considering encrypted settings.
- Open Share > Access settings > Anyone with the guest link can access. Select Editor, Reviewer or Reader. Save access settings. The Invite tab copies the guest link. The saved link also appears in Access settings. Changes to default role affect guests without an individual override; assigned account permissions remain inherited from the project. Link/password/expiry changes end existing guest sessions. Link stays valid until changed/expired. Guest sessions last up to four hours. A guest can join again if link still valid; removing a guest removes that session, not the link. To prevent rejoin disable/replace link. Password changes also revoke sessions. Test link expiry and password before using.
- Guests open link in incognito / separate browser profile, enter a fictional nickname, optional board password, acknowledge the local privacy notice. No email or registered account. Server stores acknowledgment version/time. Guest can only use the linked lesson and its pages. Guest routes are isolated from normal account routes; normal account sessions and existing assigned users are unchanged.
- Editor: can modify permitted open-board content; locked original objects are protected server-side. Reviewer: only new independent text and freehand answers; already saved objects are rendered locked. No modifying/deleting/reordering originals, changing background/files, bindings or grouping. Reader: view/pan/zoom; direct save rejected. Guests cannot manage participants, create boards, import PDFs or start moderation. Existing client-side export controls are not a guarantee against screenshots or copying material; share only intended content.
- Individual role overrides and remove session available from participant avatar and Participants tab. Writes recheck permissions within database transaction. UI polls on idle at ~1.8 seconds, periodic permission check at 8 seconds; unsaved/blocked drafts may require reopening. Not an instantaneous WebSocket role change. Presence is polling every ~5 seconds, leave grace ~20 seconds; multiple tabs in same browser session share a guest identity, not across browsers. Guest pages use same revision merge strategy; concurrent overlapping changes rejected, preserve/export draft. Guests follow existing staff moderation state via HTTP read-only endpoint.
- One guest session per browser profile at a time. Use different profiles for independent guest sessions. A copied localhost link only works on the same computer; public hosting requires HTTPS, reviewed deployment and correct proxy configuration. QR generation, separate annotation layers, device pairing, account-specific board role overrides, guest history/retention cleanup, full privacy policy and production realtime scaling are not included.

## Local acceptance — fictional test boards only
Use two existing fictional accounts or administrator + incognito guest, and a second private test board. Never test against real student work.
1. Verify `php artisan route:list --path=guest` and `php artisan route:list --path=presence` and targeted migration status.
2. Board A enable link default Editor; Board B stays private. Reload and verify settings persist and link unchanged.
3. Copy link; open incognito. Join with nickname; no account creation. Confirm header avatar and join alert.
4. Guest adds a shape or text; save; refresh both browsers; verify persisted object. Verify locked existing content cannot be altered.
5. Change guest to Reader from tutor avatar; guest may view, new write requests rejected. Confirm role display after poll. Guest should continue receiving board edits.
6. Change to Reviewer; use Pen answer/Text answer, save, verify original objects unchanged. Verify reviewer can't overwrite protected content.
7. Try another board/page ID with the same guest session; should get 404/403. Try regular project/users/member routes without authenticated account; reject. Use browser DevTools and only fictional lab data.
8. Clear override to inherit default; change Board A default; verify Board B unaffected.
9. Add password, then rejoin. Wrong password rejected; correct password works. Rotate link; old link and old session rejected. Disable link; active guests cannot read/save further. Try closed/archived board writes; rejected.
10. Close guest tab, wait grace period; verify leave alert. Open same guest link in multiple tabs within one session; verify a single participant. Start/stop tutor moderation, test guest viewport follows.
11. Confirm existing normal account board saving, continuous PDF and teaching library still work. WebSocket status for normal accounts should connect; guest polling is intentional. If normal accounts still show fallback, inspect port 8787 and ticket/redeem logs privately. Never share cookie headers, tokens, .env, or secrets.

## Rollback
Stop services. Restore affected frontend/backend files from your backup, including routes/web.php and v296 presence controller. Clear route cache. The new tables can safely remain unused; do not drop them casually because they may contain guest history. Only use a verified database backup / targeted rollback if you intentionally want to remove the new tables. Guest-saved board edits already committed are ordinary board revisions and must not be deleted just to roll back code. Restore prior source and rebuild. No automatic database rollback is provided.

## Verification in this package
PHP syntax checked; 19 pure policy checks using reference Scene; 9 browser checks using actual updated React sharing/presence code with mocked API; full frontend TypeScript checked using available tsc 5.8.3 and uploaded dependency declarations. No actual Laravel app/database or Windows Vite production build was run here. Controller transactions, migrations, session cookies, CSRF, guest landing/actual Excalidraw interaction, direct HTTP attacks and multi-browser collaboration require local integration acceptance. PowerShell registration script is unexecuted in this Linux environment.
