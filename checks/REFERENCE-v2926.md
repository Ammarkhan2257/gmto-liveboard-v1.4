# GMTO LiveBoard v2.9.26 — Smart Dashboard & Staff Announcements

Cumulative development candidate based on v2.9.25. One FRONTEND, BACKEND and REALTIME tree. Local lab / fictional data only. No additional software packages. Not production-ready.

## New functionality
- Star/unstar up to 20 active projects per staff account; pins saved on server. Pinned projects move above the other projects in the existing alphabetic sidebar. Only authorized, active projects returned by existing room list can be displayed; that list is still limited to 200 projects. Inaccessible pins are filtered from responses and pruned when adding another pin. No localStorage of project metadata.
- Record staff board-opening requests after an authorized board ID is selected; the server verifies membership, archive state and current registered session. Stores last opening time for up to 30 distinct boards per staff account. Home displays the six most recent authorized active boards, with a personal clear-history action. This is opening history, not evidence that the canvas loaded or a lesson was attended. Original created_at and updated_at unchanged by these operations. No general Last visited sorting yet. No student/guest history.
- Staff notification dialog and real unread count for active announcements. Admin can publish confirmed plain-text notices to all enabled staff (not students/guests), withdraw notices and view read/unread state for own account. No individual read-receipt monitoring. Titles up to 100 chars, messages up to 1000; expiry 30 days, up to 30 active announcements (serialized publish with first admin row lock on supported DBs). Retained historical announcement/read records are not automatically deleted. No email, push, live participant indicators, ownership filters or tags. Do not put confidential student information into staff-wide announcements. UI warning is not a content-classification filter.
- Dashboard reads on navigation/return, manual refresh and 60-second visible-dashboard polling. No additional periodic calls during lesson view. Pin/read/withdraw/clear are idempotent; publish is not, so after ambiguous network error refresh before retrying. Error state does not block the existing dashboard or lesson opening. Existing teaching editor and GuestApp source regions unchanged.

## Installation — when back on laptop
1. Confirm v2.9.24 recovery after restart, including saved boards. Then verify v2.9.25 first using CHECKS/REFERENCE-v2925.md (personal routes, middleware, migration and password/profile tests). Do not skip prerequisite route registration. The last screenshot showed 11 migrations applied; v2.9.25 migration makes 12. Use test accounts only. Stop all three services, save/export open work, create a new verified restorable SQLite snapshot and back up source/routes/bootstrap/config. Do not share .env or the DB. Previous backups do not include later work.
2. Verify SHA256 of installed OnlineApp.tsx against CHECKS/source-sha256-v2925.txt. If mismatched, review and merge before overwriting. From this ZIP copy only the seven files listed in CHECKS/v2926-changed-files.txt into the existing frontend/backend folders (paths in previous references); all other files are cumulative. No realtime change from v2.9.25. Preserve node_modules, existing routes and bootstrap.
3. In existing backend routes/web.php inside PHP add exactly once:
```php
require_once __DIR__.'/liveboard-dashboard.php';
```
Retain all prior route includes and global LiveBoardAccountSession web middleware. Verify routes and migration status:
```powershell
php artisan route:clear
php artisan route:list --path=lb/dashboard -vv
php artisan migrate:status
```
Expected GET lb/dashboard and POST pin, visit, clear-history, read, publish, withdraw under lb/dashboard. Web session, CSRF, auth, NoStore, throttle and global registered-session generation middleware must be present. Only after backup verification:
```powershell
php artisan migrate
php artisan migrate:status
```
Expected 13/13 migrations Ran if baseline has 12 and no unrelated migrations. Stop if an error appears. Never use migrate:fresh/reset. New migration creates four tables; no changes to scene tables.
4. Frontend: npm run build -- --config vite.online.config.ts. Start all three services using previous references, hard-refresh and sign in with fictional staff accounts. Check existing Home boards and Team Settings first. Test pinning, recent board opening and the Notifications bell. No paid email or push service needed.

## Required local integration tests (not run here)
- Anonymous, stale-generation, disabled, guest and registered-student requests must be denied on all dashboard endpoints. Verify forged room/lesson/user IDs cannot reveal cross-project data, user_id is never accepted from client, tutor cannot publish/withdraw, CSRF and rate limits work. Attempt access after assignment removal, archive and restoration. Check actual SQLite transactions, concurrency, uniqueness, count limits, read visibility and no scene/creation/modified timestamps changed. Test distinct staff accounts, two tabs, logout and sign-in. No notification or profile data may enter guest routes.
- Pin/unpin and persistence across browser sessions, accurate alphabetical grouping, count limit, inaccessible pins, board open history and clear-history with cancellation. Check 200-project listing limitation. Opening a board should not depend on successful history recording. Verify no visits for thumbnail fetches and no guest visits. Visit timestamps reflect opening requests, not attendance.
- Publish and withdraw using admin, mark read using tutor, verify separate unread counts and literal HTML/script rendering, expiry and active cap, no sensitive values in audit, real server rollback if audit insert fails. Check failure/retry and refresh before retrying ambiguous publish. Confirm disabled accounts denied. No email delivery involved.
- Test actual dashboard layout and notification modal on desktop and phone, keyboard, sidebar long names and counts, large project lists, existing archived boards, real board previews, and all previous classroom workflows. Measure traffic and responsiveness with 10 concurrent tutor/student pairs; do not count mocked checks as integrated or physical-device tests.
- Rollback: preserve dashboard records and later lesson data; migration down refuses when dashboard tables contain records. Restore prior source/routes and reviewed compatible DB snapshot only after evaluating subsequent changes. Do not reset database.

## Evidence
13 standalone PHP validation assertions; 13 mocked Chromium component checks (hook, inbox and recent cards); reconstructed frontend TypeScript 5.8.3; all bundled PHP syntax checks; ZIP integrity. Test fixture uses fictional data, including literal markup as an escaping test. No full installed Laravel/Windows build, actual database/route/authorization integration, physical-device test or live deployment. Previous CHECKS entries are historical, not rerun acceptance. No full dashboard visual test: sidebar wiring checked by TypeScript/source review only.
