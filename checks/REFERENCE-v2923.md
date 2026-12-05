# GMTO LiveBoard v2.9.23 — Project management (development candidate)

One cumulative package based on v2.9.22. Administrator-only whole-project archive, restore and saved-page duplication. **Use fictional local data until full integration tests pass. No production deployment.** There is one frontend. Desktop teaching editor and realtime Node code unchanged. Project ownership metadata, project notifications, permanent deletion and coordinator permissions not implemented.

## Installation gate
1. Complete local acceptance of v2.9.22 first. If not installed, read CHECKS/REFERENCE-v2922.md and earlier references, including all prior route includes, middleware, guest/presenter prerequisites and migrations. Stop services, export unsaved drafts and back up the full source/configuration and a verified restorable database. Test on a disposable database, never real student data.
2. Compare existing frontend/backend/realtime files against CHECKS/source-sha256-v2922.txt. New core controller replacement is based on the uploaded v2.9.1 controller in gmto-liveboard-v1.4.zip (backend-v291/LiveBoardController.php). **Do not overwrite a different installed controller.** Run in PowerShell:
```powershell
cd "$HOME\Music\gmto-liveboard-v1.5-backend"
(Get-FileHash .\app\Http\Controllers\LiveBoardController.php -Algorithm SHA256).Hash.ToLower()
```
Expected exact SHA256: `d3001e45271fb3a7f68b21daea3848248f8ba8a8b7518a099a5871f28d44520d`. If it differs, stop and review the actual controller against CHECKS/project-core-controller.diff; merge only after checking all routes/guards. This package must not be partially installed; archived boards must not be enabled before the write guard is active. Never delete original folders, dependencies or .env.
3. Copy the new/changed source files listed in CHECKS/v2923-changed-files.txt into the matching existing applications. For an older baseline follow all earlier instructions first. Register once in existing routes/web.php within PHP:
```php
require_once __DIR__.'/liveboard-projects.php';
```
Verify routes use web/session, CSRF, NoStore, auth, throttle and LiveBoardAccountSession. Run:
```powershell
php artisan route:clear
php artisan route:list --path=lb/projects -vv
php artisan migrate:status
php artisan migrate
```
The two routes are POST preview and POST commit. New migration adds lb_rooms.project_archived_at and lb_lessons.archived_by_project. Back up and verify database schema before migration. Earlier migrations remain required. Build frontend using `npm run build -- --config vite.online.config.ts`. Restart Laravel/frontend with existing instructions; keep realtime server at accepted v2.9.21+ version. Sign in as local administrator. Open a project > settings gear > Project lifecycle. Archived projects appear in Archive, including empty archived projects returned by /rooms. Click the archived project folder, then settings gear to restore.

## Behaviour and limits
- All three actions require administrator reauthentication, explicit confirmation and server-recomputed preview digest. Preview contains counts/state and, for duplicate, saved page IDs/revisions. It does not guarantee a snapshot of unsaved drawings, every token, or in-flight requests. Confirmation should occur after participants finish their lesson and save their work. The UI does not implement idempotency keys; after ambiguous network failures check archive/project list and audit before retrying, especially duplication.
- Archive marks only currently unarchived boards as archived by this project, keeps prior archive and closed dates, disables all enabled guest-sharing settings, revokes unrevoked guest sessions (including expired rows) and deletes outstanding project tickets. New realtime admission/revalidation denies archived rooms. Existing core write paths using room manage/lock guard reject edits, creation, rename, single-board restore, and copying within archived projects. Staff readers may still view permitted content. Previously loaded data cannot be recalled; old connections may take a lease interval to fail. Administrative handover/invitation workflows can still alter membership; no claim that archived projects freeze every administrative action. Other custom routes and actual moderation/cache behavior require audit.
- Restore clears only the project-applied archive flags; individually archived boards remain archived and closed boards remain closed. Guest links stay disabled, old sessions remain revoked. Staff may explicitly re-enable sharing later through existing settings, which rotates the disabled link. No automatic guest re-admission.
- Duplicate creates a fresh project and new lesson/page IDs, new dates and revision zero snapshots from saved scenes, including embedded raster assets. Existing closed/archived state is represented on the copy; no old timestamp/history is copied. No memberships, guest settings, links, guest sessions, activity history, prior revisions or author records are copied; administrator alone has access by default and can explicitly assign later. Maximum 20 boards, 100 saved pages and 32 MiB scene payload per copy; copies with missing/invalid scenes fail atomically by design. Separate attachments/custom data outside the saved scene are not copied; verify actual source schema. Original records are unchanged. Project list still has existing 200-project API limit.
- No project owner field or transfer, notification settings, hard deletion, new paid dependency, or new Node code. Project membership is not ownership. No application data changed during package creation.

## Required local acceptance (not executed here)
1. Verify source hashes, route middleware, migrated schema, installed frontend build and both registered and guest APIs; check admin-only access, unauthorized/non-member calls, CSRF, stale session, wrong password and stale preview. Use fictional users/boards.
2. Test mixed project (open, closed, individually archived), empty project and long project. Save content, record original IDs, hashes/revisions, board status and memberships. Archive then inspect active sidebar and Archive; attempt direct legacy writes, individual restore, guest join/save/share, realtime admission and new board creation. Verify other projects unaffected. Restore and compare original status, IDs, content, timestamps and membership; confirm old guest links stay disabled and revoked sessions cannot rejoin. Verify no alternative write routes bypass the guard. Test concurrent save/archive/restore and deadlock rollback; review cache and moderation state. Verify previously loaded content cannot be retroactively removed.
3. Duplicate a small project with embedded images, closed/archived boards, guest settings and prior history. Compare scene content, new IDs, dates, zero revision, no members or share links and unchanged source. Test invalid/missing scene, byte/page/board limits, stale revisions, concurrency and intentional transaction failure. Test lost response before retry. Check audit entries and visible card dates. Test 10+ concurrent classrooms, physical phones, tablets, editor regressions and original v2.9.22 security and handover acceptance.
4. Rollback: restore code/routes from backup only in conjunction with a verified compatible schema; archive migration refuses down while project markers exist. Restore archived projects intentionally first or restore a complete consistent database backup in a disposable environment. Removing code does not undo completed archive, link revocation or copies. Never delete data or erase audit records just to roll back.

## Evidence
35 standalone PHP policy assertions, 11 mocked Chromium component checks, reconstructed TypeScript and PHP syntax validation. No actual Laravel runtime/database, transaction rollback, installed controller match, full Vite build, physical device, real socket or end-to-end archive acceptance run. Historical CHECKS are historical only. Preview screenshot uses fictional mock API data.
