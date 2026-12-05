# GMTO LiveBoard v2.9.17 — Phone student requests and Your Turn
**Local acceptance candidate. Do not deploy to production.** Cumulative frontend patch for v2.9.10+ with the registered v2.9.7–10 guest/presence/moderation backend. Includes the v2.9.12–16 frontend changes. This is not a full replacement application. No additional package dependencies or realtime files.

## Behaviour
- Phone guests may raise a hand or cancel their pending request. Readers can request writing. Existing Reviewers and Editors can raise a hand but do not need elevation.
- Authorized staff get a compact floating request panel only when active requests exist. Acknowledge, decline, approve a writing request for five minutes, or end an approved turn early. No desktop/tablet toolbar redesign. Staff notice is a deliberate cross-device functional addition.
- Your Turn temporarily changes a Reader's effective role to Reviewer, **not Editor**. Existing reviewer rules allow independent pen/text answers, protect existing and saved elements, and forbid file/background changes. The permanent role override and board default are unchanged. Student may tap Explore to write if following a presenter. Saving before expiry is essential; any unsaved work rejected after expiry should be exported as draft. No automatic commit or offline guarantee.
- Requests expire after two minutes; grants expire after five minutes, using server time. Only current authorized staff can approve or decline; approval requires a live guest heartbeat. Every guest save uses the current effective role inside the existing board transaction. Guest/session revocation, link changes, explicit role changes and board default changes invalidate grants. Closed or archived boards cannot be elevated; archive/restore audit events since request/approval are checked to prevent resurrection. No student self-approval or full Editor escalation. Multiple tabs of one guest session share the same grant.
- Request UI uses separate six-second polling; existing page/role synchronization has its own polling cycle. This is not instant or WebSocket messaging. Additional request load and throttling must be tested. UI currently covers phone guests, not registered student requests. No changes to presenter delegation.

## Install later (no laptop action now)
1. Export unsaved work. Stop local frontend and PHP server. Back up the **actual** frontend and backend files and database to a location outside application roots. Verify a recoverable database backup. Confirm existing guest tables, routes and v2.9.10 presenter handoff are installed. Use fictional test boards only.
2. Copy CONTENTS of `FRONTEND` to `$HOME\Music\gmto-liveboard-v1.4` and CONTENTS of `BACKEND` to `$HOME\Music\gmto-liveboard-v1.5-backend` (replace matching files only). Do not delete previous folders, `.env`, database, `node_modules`, `vendor` or storage. This patch assumes the backend guest controller and route file match v2.9.10; if local versions differ, compare before replacing. No realtime replacement.
3. In the backend PowerShell, apply **only the new migration** after verifying backup. Do not run migrate:fresh or reset.
```powershell
cd "$HOME\Music\gmto-liveboard-v1.5-backend"
php artisan migrate:status
php artisan migrate --path=database/migrations/2026_12_04_000317_add_liveboard_guest_turns.php
php artisan route:clear
php artisan route:list --path=student-turn
```
Expect signed-in GET/POST `lb/lessons/{lesson}/student-turns` and guest GET/POST `lb/guest/lessons/{lesson}/student-turn`. Stop if migration or route checks fail. Existing `share-settings`, `guest-role` and moderation routes must still be registered.
```powershell
$phpTemp = "$env:LOCALAPPDATA\GMTO\php-temp"
New-Item -ItemType Directory -Path $phpTemp -Force | Out-Null
$env:TEMP = $phpTemp
$env:TMP = $phpTemp
php artisan serve --host=127.0.0.1 --port=8000 --no-reload
```
4. If realtime is stopped, start it in its own terminal (unchanged):
```powershell
cd "$HOME\Music\gmto-liveboard-v1.5-realtime"
node --env-file=.env server.mjs
```
5. Frontend terminal:
```powershell
cd "$HOME\Music\gmto-liveboard-v1.4"
npm run build -- --config vite.online.config.ts
npm run dev -- --config vite.online.config.ts
```
Only start dev after successful build. Use `http://localhost:5173/?online=1`; local host is not directly accessible on another phone. Use controlled private device testing, not public exposure of local dev servers.

## Mandatory acceptance before production
- Tutor and fictional guest in separate browser profiles; phone Editor/Reviewer/Reader. Hand request, cancel, acknowledge, decline and retry. Tutor panel must disappear after completion. Guest names and role controls should remain readable. Verify touch targets, overlays, portrait and landscape, follow/explore and desktop/tablet regression.
- Reader requests writing; tutor approves; guest can add independent pen/text only, cannot alter existing content or files. Test direct unauthorized API requests, cross-board IDs, stale request identifiers, non-staff approval, expiration and early revocation. Check existing Editor/Reviewer permissions remain unchanged. Verify role changes, board default changes, link rotation, revoke, expiry, archive/restore, closed board and multiple browser sessions. Test simultaneous staff and guest actions and concurrent saves, including draft recovery on expiry. Verify permission failures on server, not merely hidden tools.
- Test full Laravel migration, query execution, audit table action names on installed version, CSRF, route registration and throttle behaviour with at least ten pairs. Verify both old and new flows with no real student information. No production deployment until accepted.

## Evidence
Full reconstructed frontend TypeScript 5.8.3 passed using archived dependency typings. 27 pure PHP state/role assertions passed. All 4 PHP files linted. Browser navigation was blocked in this environment; an inline fixture also timed out before showing the controls, so no browser assertions passed. No complete Vite build, actual Laravel runtime, DB migration, permission requests, or device tests were performed. Policy tests do not verify HTTP authorization, transactions, audit queries or save integration. No live source or database modified. Tracker records candidate status, not live acceptance.

## Rollback
Stop servers, restore original backed-up affected frontend/backend files, remove newly added frontend components and helper files if appropriate, clear route cache, restart. The four nullable migration columns can remain unused with old code; do not destructively roll back schema while new backend is running. Database restoration only from a verified backup if needed. Keep draft exports and existing lesson history.
