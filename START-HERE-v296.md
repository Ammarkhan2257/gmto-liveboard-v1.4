# GMTO LiveBoard v2.9.6 — Participants & Classroom Interface

Incremental update for the installed v2.9.5 menu-consolidation frontend. Use the local fictional-data lab only until acceptance passes. This is one ZIP containing two targeted updates, NOT a replacement for the whole frontend or Laravel project. Do not copy the ZIP root itself into either project.

## What's included
- `FRONTEND/src`: eight new or replacement source files, preserving v2.9.5 menus, v2.9.3 library and drawing actions.
- `BACKEND`: three additive PHP files and one route-registration helper; existing controllers and database schema untouched.
- `CHECKS`: pure PHP lease tests and results of mocked browser and source checks.

### Behavior
The header displays the authenticated user's profile and other active accounts. Share opens the same dialog from the header and Board menu. Invite searches existing accounts for administrators only, and assignment/removal requires explicit confirmation that project-wide membership is affected. Access settings use existing project-wide student-editing permission. A copied private URL is not an invitation token and cannot grant access. The participant list distinguishes current board presence from assigned project accounts. Account profile offers return to projects, sign out and existing moderation action when available. No fake participant, guest or individual board role controls.

Presence is separate from the existing WebSocket save-change hints. The frontend sends authenticated, CSRF-protected heartbeats every five seconds to the lesson-scoped endpoint. The server validates board membership and derives identity and roles from the authenticated account and current database access. The local file cache stores account IDs and heartbeat times only, under an expiring lock; account leases expire after 20 seconds. Multiple tabs by one account are deduplicated. On expiry, the remaining browser shows the departure on its next poll (normally 20–25 seconds after the last heartbeat). The first snapshot or recovery after a failed poll establishes a baseline instead of sending false notifications. Toasts display up to three at a time for four seconds; dismissible, silent and nonmodal. Background browser timer throttling or longer internet outages may affect presence timing. This is near-live polling, not WebSocket presence, and is not an attendance record. Cache design is for the single-host local lab; shared cache and capacity testing are necessary before multi-server production deployment.

## Install (copy and replace)
1. Export unsaved drafts. Stop the Vite and PHP backend terminals with Ctrl+C. Leave Node realtime service running if healthy.
2. Back up the eight affected frontend files. Copy the CONTENTS of `FRONTEND` into `C:\Users\engr2\Music\gmto-liveboard-v1.4`, replacing only the supplied files. Keep dependencies, configuration, local storage, and other source files.
3. Copy the CONTENTS of `BACKEND` into `C:\Users\engr2\Music\gmto-liveboard-v1.5-backend`. This adds three PHP files and a helper; it does not replace `routes/web.php` or any existing controller. Do not copy them into the frontend. The Node realtime directory needs no update.
4. In the PHP backend terminal:

```powershell
cd "$HOME\Music\gmto-liveboard-v1.5-backend"
powershell.exe -NoProfile -File .\Register-Presence-v296.ps1
```

The helper checks PHP syntax, backs up `routes/web.php`, appends an include only if absent, clears route cache, confirms the new route, and restores the original route file if registration fails after modification. No database migration. If PowerShell execution policy or the helper blocks the update, do not bypass the policy blindly; inspect the helper and register `require __DIR__ . '/liveboard-presence.php';` inside the existing PHP `routes/web.php` after making a backup. Verify with `php -l routes/web.php`, `php artisan route:clear`, and `php artisan route:list --path=presence`.

Restart the backend, preserving the working temp-directory fix:

```powershell
$phpTemp = "$env:LOCALAPPDATA\GMTO\php-temp"
New-Item -ItemType Directory -Path $phpTemp -Force | Out-Null
$env:TEMP = $phpTemp
$env:TMP = $phpTemp
php artisan serve --host=127.0.0.1 --port=8000 --no-reload
```

5. First/frontend terminal:

```powershell
cd "$HOME\Music\gmto-liveboard-v1.4"
npm run build -- --config vite.online.config.ts
```

If successful:

```powershell
npm run dev -- --config vite.online.config.ts
```

Open `http://localhost:5173/?online=1`, then Ctrl+Shift+R. Do not open the offline practice root. If realtime service stopped, restart it separately using `cd "$HOME\Music\gmto-liveboard-v1.5-realtime"` and `node --env-file=.env server.mjs`.

## Acceptance tests — fictional test accounts only
1. Header has self profile, Share and existing save/export controls. Board > Share opens same dialog. Existing library and tools work.
2. Admin opens Invite and searches an existing fictional account. Confirm project-wide assignment, verify member and remove only a disposable test assignment if needed. Student cannot assign/remove accounts.
3. Copy private board link. An assigned signed-in account can open it; an unassigned non-admin account is denied. No anonymous access.
4. Use separate browser profiles (regular + incognito), distinct test users, same lesson. First user receives one join alert and sees second avatar. Click avatar: name/role/access correct. A second tab for the same user does not duplicate avatar or trigger a join.
5. Close one of the second user's two tabs: no departure while the other remains connected. Close the last tab: departure after lease expiry (normally 20–25 seconds after last heartbeat). Toast disappears in four seconds; close button works.
6. Open a different lesson in the same project: no cross-lesson presence. Try direct presence POST with unauthorized test account; must return 401/404 (or 403 under server policy), not data. Temporary disconnect/reconnect: no false replay after failed poll.
7. Tutor starts/stops moderation via existing panel or own profile. Assigned student follows existing moderation mode. Verify viewport and page sync separately.
8. Test project-wide student editing toggle on a disposable project only. Reader must not save direct changes; restore original setting. Existing API enforcement must be verified.
9. Insert resource, annotate, save, refresh, reopen. Verify no lost data. Then two separate assigned test accounts simultaneously edit and verify persisted content.
10. Confirm browser console has no new errors and layout works on smaller laptop.

## Rollback
Stop frontend and PHP. Restore eight frontend files from backup. Restore the original `routes/web.php` backup path printed by the helper; alternatively remove ONLY the added require line from web.php. Run `php artisan route:clear`. Three added PHP files may remain dormant or be moved outside the project after restoring the route. Restart PHP and Vite. No schema rollback or data deletion is needed.

## Verification and limitations
TypeScript application and Node config checks passed using uploaded dependencies. 14 browser checks passed against real React components with mocked HTTP endpoints; 9 standalone PHP lease tests passed; all three PHP files passed syntax checks. Actual Windows Vite build, route registration helper execution, real Laravel authorization/cache behavior, two-browser collaboration and production load have not been verified here. The supplied historical backend source was inspected, but the actual installed Laravel server is not available in this environment. No QR/device pairing, guest invitations, per-board role management, remote cursor tracking or moderator delegation are introduced. Existing project-level role semantics are retained. No new software dependencies, database migrations, paid services or realtime service changes.
