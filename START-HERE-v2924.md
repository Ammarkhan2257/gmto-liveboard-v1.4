# GMTO LiveBoard v2.9.24 — Team Settings (development candidate)

Cumulative from v2.9.23. First slice of M4: organisation name, brand initials, approved accent, guest welcome and staff help text. Existing permissions, notice, editor and realtime protocol unchanged. Only test locally using fictional data. This is not a production-ready deployment.

## Install only after accepting v2.9.23 locally
1. Follow CHECKS/REFERENCE-v2923.md and its prerequisite references. Stop services, export unsaved drafts, make a restorable full database and source/config backup. Test with disposable data. Compare installed files with CHECKS/source-sha256-v2923.txt. In particular, verify the installed Guest Controller and OnlineApp hashes before overwriting; if different, review and merge rather than replace. Preserve .env, dependencies and unrelated files.
2. Copy the eight files in CHECKS/v2924-changed-files.txt to the corresponding applications. All other source files are cumulative and unchanged from v2.9.23. Add exactly once in existing routes/web.php within PHP:
```php
require_once __DIR__.'/liveboard-organisation.php';
```
3. Verify web/session, CSRF, auth, throttle, NoStore and the existing LiveBoardAccountSession middleware apply as appropriate. Run from backend:
```powershell
php artisan route:clear
php artisan route:list --path=lb/organisation -vv
php artisan migrate:status
php artisan migrate
```
Expected new endpoints: GET branding, GET settings, POST settings under lb/organisation. Migration creates singleton lb_organisation_settings with GMTO defaults. Must complete migration before restarting; updated invitation endpoint reads this table. Never install only the frontend or guest-controller replacement.
4. Frontend: npm run build -- --config vite.online.config.ts. Restart using existing instructions. Sign in as administrator; use Team Settings in account menu/sidebar. No Node changes relative to v2.9.23.

## Scope and decisions
- Organisation settings changes require fresh enabled admin, current password, expected row version, validated plain text and approved colours. Update and audit insert are in one transaction. No password or guest tokens returned in settings. Same-value updates do not increment version. Guest branding fields returned only after existing invitation checks; no staff help or settings version included. Staff help returned to registered staff, registered student help generic. Existing four-hour guest session/notice/password/access checks retained. Branding refreshes on dashboard load/account change and successful save; guest invite view loads on invitation validation. Not pushed to open classrooms. Initials/colour, not uploaded logo; accent affects branding elements, not all controls. No sharing-policy, session-policy, privacy-policy, profile editing, notification or coordinator changes. No new software dependencies.
- Existing audit records contain actor/action/target/time, not field values or password. Do not include personal/student information in public welcome message. Use plain single-line text; lengths/colour list validated on server.

## Required local tests (not yet executed)
- Verify actual route registration/middleware and migrate on disposable DB. Check anonymous, suspended account, student and tutor denied admin GET/POST; verify CSRF, stale session, wrong password, invalid fields, same-value update, conflict between two admins, transaction rollback and persisted audit. Verify no password leakage and guest branding allowlist; invalid/expired/archived invite denied, valid invite still requires original password/acknowledgement and guest permissions unchanged. Test existing logged-in and guest editor on physical phones, tablet and desktop; regress v2.9.23 project lifecycle, handover, security and saved boards. Verify settings save/reload and sign-out, mobile modal, contrast, long names and network error recovery. Full Windows build and Laravel/DB integration not run in packaging environment.
- Rollback: restore prior source/routes together with compatible database backup. Migration down refuses when settings version >1; export settings and use tested restore plan. Do not erase audit data or reset teaching records. Prior application can use retained additive table only after verifying compatibility.

## Evidence
31 isolated PHP policy assertions, 11 mocked browser checks (actual React settings component), reconstructed frontend TypeScript, PHP syntax lint for all included PHP files. No full Vite build, actual Laravel runtime/database, transaction/concurrency, actual installed hash match, end-to-end guest join, physical device or load tests. Historical CHECKS retain historical results only. Screenshot uses fictional settings and mocked API.
