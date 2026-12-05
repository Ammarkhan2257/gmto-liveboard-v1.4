# GMTO LiveBoard v2.9.21 — unified classroom + account security candidate

**LOCAL LAB ONLY — do not deploy with real student records until all installed integration and security checks pass.** One authoritative frontend based on v2.9.17 classroom functionality, including Hand fix, v2.9.18 dashboard, v2.9.19 directory and v2.9.20 invitations. This is an incremental package for an existing v2.9.10+ installation with its guest/presence/moderation dependencies. It is NOT a standalone frontend or full Laravel project. No new package dependencies. It requires frontend, backend, realtime and database changes together. It does not add a Coordinator role, MFA, general idle/absolute expiry, account deletion, or project transfer.

## 0. Stop, back up, verify
- Save/export unsaved drafts, stop all three services. Back up the full affected source, routes, bootstrap/app.php, .env and a verified restorable database snapshot. Keep secrets private. Use fictional accounts only. Confirm current Laravel schema and that you have the prior guest and presenter routes and migrations through v2.9.10.
- Compare `Get-FileHash "$HOME\Music\gmto-liveboard-v1.4\src\OnlineApp.tsx" -Algorithm SHA256` and `Get-FileHash "$HOME\Music\gmto-liveboard-v1.5-realtime\server.mjs" -Algorithm SHA256` to CHECKS/baseline-hashes.json. These are sentinel checks, not proof that all local files match. If a hash differs, stop and merge with your actual source. In particular, do not overwrite a customized realtime server; this candidate uses the supplied hint-only server and existing hub.mjs, not an arbitrary WebSocket implementation. Confirm existing dependencies, source and routes before copying.
- Read prior v2.9.17 and v2.9.20 local instructions (included as REFERENCE files) if not installed. Existing 2.9.10 guest/presenter prerequisites are mandatory. Do not use both old frontend variants again.

## 1. Backend
Copy BACKEND contents into existing `C:\Users\engr2\Music\gmto-liveboard-v1.5-backend`. Keep all other files. Review current `routes/liveboard-guests.php` and `LiveBoardGuestController.php` before replacing (v2.9.17 source, not a downgrade to v2.9.10). All other backend additions are new files, or the exact v2.9.20 staff additions. Do not replace `routes/web.php`, `routes/api.php` or `bootstrap/app.php` wholesale.

Ensure existing routes/web.php requires all prior board, guest, presence, moderation files; add each missing include exactly once inside its PHP block:
```php
require_once __DIR__.'/liveboard-staff.php';
require_once __DIR__.'/liveboard-account.php';
```
In existing routes/api.php add this exactly once inside PHP:
```php
require_once __DIR__.'/liveboard-realtime-access.php';
```
The old `liveboard/redeem` route is used only by the supplied old hint server. Once verified no other integrations rely on it, remove its old registration (not the entire api.php); use the new staff-admit/staff-check routes with the new realtime server. Do not run old server against this upgrade. If a different deployment has other uses, stop and audit first.

In existing Laravel 11/12-style `bootstrap/app.php`, add this line inside the **existing** `withMiddleware(function(Middleware $middleware):void { ... })` callback, preserving all other middleware and routing configuration:
```php
$middleware->appendToGroup('web', \App\Http\Middleware\LiveBoardAccountSession::class);
```
This is required for the session generation check, legacy direct-create restriction and realtime ticket binding. It must run after session start and before protected controllers; verify with route:list -vv and actual requests. If Laravel bootstrap differs, stop and adapt, do not guess. Scope is `/lb/*`, excluding `/lb/guest/*`, `/lb/csrf`, `/lb/staff/accept`, login and logout handling. Non-LiveBoard endpoints and independent guest invitations are not covered by registered-account suspension.

Set `LB_ALLOW_TEST_ACCOUNTS=false` (default). The legacy POST /lb/users endpoint is denied by this middleware except explicit local/testing opt-in; no direct account-creation form in the new directory. Keep `APP_DEBUG=false` for anything beyond fictional local tests; never log passwords or invitation tokens. Staff invitation mail still needs actual configured SMTP; see reference. No emails were sent.

In PowerShell:
```powershell
cd "$HOME\Music\gmto-liveboard-v1.5-backend"
php artisan config:clear
php artisan route:clear
php artisan migrate:status
php artisan route:list --path=lb/account -vv
php artisan route:list --path=lb/staff -vv
php artisan route:list --path=api/liveboard -vv
```
With verified backup, use migration status to ensure prior migrations exist and apply only missing additive migrations, in order:
```powershell
php artisan migrate --path=database/migrations/2026_12_04_000317_add_liveboard_guest_turns.php
php artisan migrate --path=database/migrations/2026_12_04_000320_create_liveboard_staff_invitations.php
php artisan migrate --path=database/migrations/2026_12_04_000321_add_liveboard_account_security.php
php artisan migrate:status
```
If any fails, stop, inspect schema and restore if needed. Do not blindly retry partial DDL or run migrate:fresh. Verify registered routes/middleware again. All old registered sessions must sign in again after install. Guest sessions use existing independent invitation system.

## 2. Realtime and frontend
Copy REALTIME contents to existing `C:\Users\engr2\Music\gmto-liveboard-v1.5-realtime`, preserving `.env`, `hub.mjs`, package.json and node_modules. The server is still hint-only, not a new drawing transport; it uses the shared secret and origin allowlist. New admission checks ticket generation, enabled account and current project membership. It rechecks every 2 seconds and limits the local authorization lease to 5 seconds measured from check start. No hints sent/received on expired lease; failures close socket. Network/event-loop delays and HTTP requests already in progress are not proven instantly revocable. Actual WebSocket dependency and integration were not available here; test with the installed `ws`. Additional validation traffic must be load-tested (about 5 validation requests/sec for 10 open staff sockets before admissions/other traffic). Do not claim zero additional hosting load.

Copy the ONE FRONTEND folder's contents into existing `C:\Users\engr2\Music\gmto-liveboard-v1.4`. No deletion of source, package.json, .env, node_modules or data. Build and start the established frontend:
```powershell
cd "$HOME\Music\gmto-liveboard-v1.4"
npm run build -- --config vite.online.config.ts
npm run dev -- --config vite.online.config.ts
```
Restart Laravel in separate terminal (existing PHP TEMP workaround) and realtime `node --env-file=.env server.mjs` in its own terminal. Open http://localhost:5173/?online=1 and hard refresh. Sign in again. Verify the server's new startup message, actual WebSocket admission, and route behavior before testing suspensions.

## 3. Local acceptance — fictional users only
- Admin Users > Directory, Project assignments, Invitations, Account security. Confirm account metadata shows recorded timestamps or Not recorded (server time). Account security lists tutors only and password confirmation required. Test incorrect password, stale expected status, cancellation, unauthenticated / tutor direct API calls, CSRF, admin/student target denied. Never type a real password into test logs. The existing admin routes must still enforce assignment boundaries.
- In separate profiles, sign in as admin and fictional tutor, open a board as tutor with actual WebSocket connected, then suspend tutor as admin. Verify new API reads, writes, presence, moderation, share and tickets are denied; live hint sending/receiving stops within tested lease window; existing sessions cannot resume after reactivation; login disabled; board and all project memberships/history remain. In-flight HTTP operations and local drafts/browser content are not erased by suspension. Do not promise instant screen clearing or retroactive undo. Check reactivation requires fresh sign-in; verify permissions with assigned project only. Test concurrent login/suspend/reactivate, stale cookie and ticket, multiple tabs, backend outage, disabled actor, membership remove/readd, route bypasses, old redeem disabled, cache/remember token behavior. Test actual database concurrency on disposable database.
- Verify audit rows, last-sign-in metadata, no raw passwords in logs, no direct user creation in production mode. Legacy admin accounts must never be disabled or changed through this UI/API. Separate CLI and other management paths remain outside these safeguards; audit them before production. No full last-admin policy yet. Existing unverified tutor accounts are not forcibly disabled, and invitation-only creation does not enforce mandatory verified login for all historical accounts.
- Verify guest join, student turns, Hand tool, desktop/tablet/phone controls, rename, saving and archive remain working. Test v2.9.17 migrations and invitation flow if not already verified. Guest invitations remain independent of tutor status; revoked tutors with a valid guest invite can join in its guest role unless that invite is revoked. Review this during offboarding. This package does not transfer ownership or revoke guest invitations.
- Load test 10+ concurrent pairs, tune rechecks if necessary, confirm no authentication or polling storm; full production acceptance pending.

## 4. Verification and rollback
CHECKS includes 32 isolated PHP account-policy assertions, 3 Node lease test groups, 11 mocked Chromium checks, PHP syntax checks and reconstructed TypeScript check. No actual Laravel integration or WebSocket connection tests executed; `ws` unavailable here. Full Vite/Windows build blocked by platform-specific dependencies in previous supplied archive. Existing v2.9.20 feature test file is retained; do NOT run RefreshDatabase against your working database. Use separate verified disposable test DB only. Browser fixture files refer to local test runtime paths and mock APIs; not full application tests.

Rollback all components together: stop services, preserve exports and DB snapshot, restore backed-up frontend/realtime/backend files and route/bootstrap configuration; clear caches. Review status changes and invitations already persisted; source rollback cannot reverse them. Do not drop migrations or delete accounts blindly; use verified recovery plan. Do not restore old realtime without reviewing active credentials and revocation implications. 

Design scope: one canonical v2.9.17 classroom baseline; reversible tutor-only status changes with password reauthentication and audit; all existing roles unchanged; no Coordinator privilege expansion; additional security policy work, MFA, full offboarding, project ownership and lesson-safe timeout remain pending. No live deployment performed.
