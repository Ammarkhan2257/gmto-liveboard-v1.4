# GMTO LiveBoard v2.9.20 — M1b Staff Invitations and Onboarding

Development candidate; local lab only until acceptance. Cumulative frontend includes M1a Team Directory and M1b invitations. Requires matching v2.9.18 or v2.9.19 source variant and the existing Laravel LiveBoard schema/routes. Does NOT upgrade v2.9.16 to v2.9.17 or install the optional student-turn backend. Desktop/tablet board editor and guest joining source are unchanged. No new packages.

## 1. Back up first and check prerequisites
- Export unsaved board drafts. Stop frontend, backend and realtime services for the upgrade. Back up affected source files, routes/web.php, .env and a recoverable database snapshot using your current database engine. Never copy credentials or real records into this package. Confirm recovery is possible before migrations.
- Existing Laravel application (not included in full here): standard unique users.email and users.email_verified_at, users.role/enabled, lb_rooms, lb_members, lb_audit, web middleware with sessions/CSRF and NoStore, existing /lb/csrf and login. Inspect the actual schema and middleware. Do not proceed if incompatible.
- Frontend: `cd "$HOME\Music\gmto-liveboard-v1.4"`; `Get-FileHash .\src\OnlineApp.tsx -Algorithm SHA256`. Compare CHECKS/baseline-hashes.json and, for v2.9.19, also TeamDirectory.tsx. Select the matching FOR-v2.9.16 or FOR-v2.9.17. If hashes do not match, stop and merge instead of replacing customized source.

## 2. Add backend files (no existing backend files replaced)
Copy BACKEND contents into `C:\Users\engr2\Music\gmto-liveboard-v1.5-backend`. There are six PHP files: config, route file, controller, support policy, additive migration and a test class. Preserve existing guest/moderation routes and application source. In existing routes/web.php add this **once** inside the PHP block, alongside existing require statements (never replace the file):

```php
require_once __DIR__.'/liveboard-staff.php';
```

Review this line and existing web middleware. In backend PowerShell:

```powershell
cd "$HOME\Music\gmto-liveboard-v1.5-backend"
php artisan config:clear
php artisan route:clear
php artisan route:list --path=lb/staff
php artisan migrate:status
```

Confirm five routes: GET and POST lb/staff/invitations, POST lb/staff/invitations/{invitation}/resend, POST lb/staff/invitations/{invitation}/revoke, POST lb/staff/accept. Verify CSRF/session middleware and admin enforcement on management endpoints. If routes or existing migrations are missing, stop. With a verified backup, apply only the additive migration:

```powershell
php artisan migrate --path=database/migrations/2026_12_04_000320_create_liveboard_staff_invitations.php
php artisan migrate:status
```

## 3. Configure invitation delivery
Set `LB_STAFF_FRONTEND_URL=http://localhost:5173/` in the local backend .env. For future deployment use the exact trusted HTTPS frontend entry URL (including subdirectory if applicable), no query or fragment. It is NOT derived from the request Host. For a fictional local test only, you may use Laravel's existing log mailer with `APP_ENV=local`, `MAIL_MAILER=log`, a valid test MAIL_FROM_ADDRESS, and explicit `LB_STAFF_ALLOW_LOCAL_LOG_MAIL=true`. This mode writes the invitation secret into the Laravel log; do not share logs, use real emails, or deploy this option. Revoke/expire test invitations and securely clear test logs according to local policy. For real email, configure your authorized existing SMTP service with verified sender, TLS, APP_DEBUG=false, no request-body/secret logging, and `LB_STAFF_ALLOW_LOCAL_LOG_MAIL=false`. Do not put SMTP credentials into chat or package. SMTP acceptance is not proof of inbox delivery. Configuration is considered ready only if an SMTP transport or explicitly enabled local log transport, sender and trusted frontend URL are present. The application will refuse sending when not configured. Clear config cache after changes. No emails have been sent from ChatGPT.

## 4. Frontend and restart
Copy contents of the single matching FRONTEND variant into existing frontend folder; replaces OnlineApp.tsx and TeamDirectory.tsx (if already present), adds StaffInvitations.tsx and gmto-staff-v2920.css, carries unchanged M1a stylesheet. Keep all existing other files, especially Hand tool fix and dashboard CSS. Run `npm run build -- --config vite.online.config.ts`, then `npm run dev -- --config vite.online.config.ts` after success. Restart Laravel and realtime using established commands. Hard-refresh `http://localhost:5173/?online=1`.

## 5. Local acceptance (fictional data only)
1. Open Users > Invitations as admin. Verify directory/assignments still work and no tutor sees invitation management. Verify direct API authorization and CSRF in actual app.
2. With mail unconfigured verify Send is disabled, server rejects direct send. Configure fictional local log transport or authorized test SMTP. Invite a fictional tutor with no project, and another with a test project. Confirm, inspect list and only the privately held test mailbox/log; ensure no raw token is in API list or DB. Duplicate issue must fail. Resend after 60 seconds invalidates old link; revoke invalidates link. Expired links fail. Check delivery failure status and audit.
3. Open valid link in separate browser profile. URL fragment is removed after component initialization; refresh requires reopening original email. Enter matching new password, sign in manually. Confirm tutor role, verified email timestamp, selected project only, no extra project access, no second acceptance or overwrite of existing account. Test malformed token, expired/revoked link, disabled issuer, missing project and tampered role/email/project fields. Confirm original guest links and both editor/phone layouts unaffected.
4. Check action audit rows; test concurrent requests on actual DB engine including resend/accept/revoke and duplicate user email race. Confirm unauthorized direct endpoints, no token/password logs, correct throttle behavior and real mail delivery. Full production acceptance M6 remains separate.

## 6. Tests and rollback
CHECKS/policy-test.php is a standalone pure-PHP test (34 assertions). PHP lint, both reconstructed TypeScript checks and 12 mocked Chromium component assertions passed. Browser runner sources use temporary reconstruction paths (not a ready Windows script). Eight Laravel feature tests authored, not executed here. **RefreshDatabase is destructive to the configured test database. Never run the Laravel feature test class against your working database.** Configure a separate disposable test database and verify its effective connection/schema, then run `php artisan test --filter=LiveBoardStaffInvitationTest` there. Full Vite/Windows and actual Laravel/SMTP/DB integration not verified here. Source snapshot is partial; no live backend access.

Rollback: stop services, revoke any outstanding test invites while routes still available, restore backed-up frontend files, remove the newly added route include and clear route/config caches. Keep additive table unless approved DB rollback after backup; dropping it loses invitation history. Do not blindly run migration rollback or delete users; created accounts and memberships are real database changes that source rollback does not reverse. Use existing admin processes to review fictional data. Never remove prior guest/moderation migrations or saved boards.

## Design decisions and remaining gaps
- Tutor invitations only; no automatic admin/coordinator invitation or privilege escalation. 24h lifetime, 60s resend cooldown, one email record with token rotation, 50 invitation records/page, mail throttles. Account role/email/initial project are server-bound; password is selected by recipient. SMTP/link possession proves control of the invitation secret, not a separately established identity. Audit records issue, resend, delivery failure, revoke and accept.
- Current direct test-account creation endpoint remains available in the existing backend; this package does not enforce mandatory verified enrollment across all routes. M1c/M1d still need coordinator permissions, role/assignment enforcement, protected administrator management, suspension/reactivation, MFA, last sign-in, immediate session revocation, and production restrictions on direct account creation. Do not use with real student data until authorization/revocation tests pass.
- No new paid dependency; existing SMTP and hosting capacity/cost must be checked before live use. No production deployment. Existing API user/project caps remain 500/200.
