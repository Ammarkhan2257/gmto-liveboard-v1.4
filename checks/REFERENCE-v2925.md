# GMTO LiveBoard v2.9.25 — Personal Account Management (development candidate)

One cumulative candidate based on v2.9.24. The laptop screenshot confirmed all eleven earlier migrations ran and the pre-migration SQLite backup hash matched. The dashboard recovery after restart was not yet verified. **Local lab / fictional data only.** Do not deploy or test with real student records. No additional packages required.

## What is new
- Staff-only self-service display name and time zone, server-provided valid time zones, own email/verification and last sign-in metadata (read-only). Dashboard board/project dates use the saved zone, with automatic device time zone fallback. UTC storage and date parsing assumption follow previous version; confirm actual backend timestamps on local installation. Registered student profile and guest/editor layout unchanged. No avatar file upload, email changes, language/notification preferences, MFA or coordinator role yet.
- Staff password change: verify current password, matching new password, minimum 14 Unicode characters, maximum 72 UTF-8 bytes for bcrypt compatibility, reject same password. Password hash and session generation change, outstanding tickets deletion and audit insert are transactional. Current session logs out; all old generations rejected at subsequent protected registered API requests and realtime rechecks (not instant). Independent guest invitations, unrelated non-LiveBoard sessions, in-flight requests and already-loaded content are not revoked by this workflow. Existing login middleware adds a fresh-vs-authenticated password-hash check before binding session generation; actual race/rehash behaviour must be tested. No security email or password reset flow introduced.
- Profile updates whitelist name/timezone only, scope to authenticated enabled staff with matching generation, check expected profile version, use conditional update and audit action. No secrets or profile field values in audit record. No change to membership, role, user ID or board authorship IDs.

## Install only after verifying v2.9.24 recovery
1. Start existing v2.9.24 and verify Home, Boards, saved lessons, guest join, realtime, Team Settings and sign-in. If any fails, capture exact error before installing. Stop all three services, export unsaved drafts, back up all application source, routes, bootstrap and configuration and make a verified restorable SQLite snapshot with services stopped. The older 09:00 backup is not a substitute for a new snapshot. Do not share .env or database with external parties.
2. Verify existing v2.9.24 files against CHECKS/source-sha256-v2924.txt. For the two replaced files (OnlineApp.tsx and LiveBoardAccountSession.php), compare SHA256; if different, review and merge rather than overwrite. Copy only the eight files listed in CHECKS/v2925-changed-files.txt into their corresponding existing FRONTEND/BACKEND destinations (see previous references for paths). All other application files are cumulative. Do not delete dependencies or replace bootstrap/routes wholesale. No REALTIME changes from v2.9.24.
3. In existing backend routes/web.php inside PHP, add exactly once:
```php
require_once __DIR__.'/liveboard-personal.php';
```
Verify previously required global LiveBoardAccountSession web middleware is installed as instructed in CHECKS/REFERENCE-v2921.md. Confirm all existing route includes remain. Run in backend terminal:
```powershell
php artisan route:clear
php artisan route:list --path=lb/personal -vv
php artisan migrate:status
```
Expected endpoints: GET and POST lb/personal/profile, POST lb/personal/password; web session/CSRF, auth, NoStore, throttle and account session middleware. After confirmed backup, apply migration:
```powershell
php artisan migrate
php artisan migrate:status
```
Expected 12/12 migrations Ran if baseline has 11 and no unrelated migrations. Stop if errors; never run migrate:fresh/reset. Do not start updated frontend before backend and migration. Reconfirm the SQLite file and settings.
4. Frontend: `npm run build -- --config vite.online.config.ts`. Restart services as in earlier instructions, hard-refresh, sign in with fictional staff account. Open Account from sidebar or profile menu. Existing account role and email remain read-only; guests retain existing join flow.

## Required acceptance tests (not executed here)
- Confirm v2.9.24 recovery first. Check anonymous, disabled, stale, registered student and guest access denied on all three endpoints, staff can read/change only own record. Try forged user ID/role/email (must not change target, identity or permissions), invalid timezone, blank/long/control name, version conflict, same-value profile save and rollback if audit fails. Verify saved name, user directory update on refresh, time zone/date across midnight and DST; device fallback. Check UTC timestamp convention in real DB. Verify old name changes do not alter lesson data.
- In two independent browsers, sign into fictional tutor account, save/close open work, change password in one. Confirm incorrect old password, mismatch, length/byte limit, same password and CSRF rejected; correct change signs out and new password works, old password fails. Confirm stale session and tickets denied, active websocket loses access within existing lease design, no session resurrection after re-login, concurrent login/password-change and Laravel automatic rehash behaviour. Verify transaction failure leaves password/version/tickets/audit unchanged. Check logging does not disclose credentials. Test actual API rate limits. Regress suspend/reactivate and existing guest, classroom, project archive/restore, invitation and handover functions. Full Windows build and Laravel runtime tests pending.
- Test Account on physical phone/tablet, desktop, keyboard, modal cancel, loading and network error recovery. Password network failure may be ambiguous; sign in again rather than retry blindly. Do not change passwords while other unsaved lesson work exists. Never use real accounts for acceptance.
- Rollback: prior source/routes and compatible verified backup, only after evaluating any later password changes and profile records. Migration down refuses if modified profile metadata exists; restoring older database may revert passwords and invalidate subsequent lesson work. Preserve history and use reviewed restore plan; do not reset the database.

## Evidence
39 standalone PHP policy assertions, 13 mocked Chromium component checks, reconstructed frontend TypeScript 5.8.3, PHP syntax checks and archive integrity. Mocked component tests do not verify server authorization, database transactions, real session revocation, integrated dashboard, actual Windows build or physical devices. Preview contains fictional data. Prior CHECKS files are historical evidence, not new tests of prior features.
