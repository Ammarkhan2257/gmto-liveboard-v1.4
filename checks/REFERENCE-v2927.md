# GMTO LiveBoard v2.9.27 — Teaching Resources (M5a)

One cumulative development candidate based on v2.9.26. Local lab and fictional data only. No paid services, new dependencies or new database migration in this slice. Existing desktop teaching editor, guest interface and realtime source are unchanged. All prior integration and security acceptance requirements remain open.

## What is new
- Staff-only Resources entry in dashboard sidebar. Search and subject filter for eight immutable bundled templates: structured lesson, coordinate grid (−5 to +5 on each axis), number line (−10 to +10), series circuit, atomic shell model, simplified animal cell labelling, exam practice layout and tutor training layout. These are editable starter layouts, not a full curriculum or finished exam papers. The training template is not a separate staff-only destination project; select a staff-only project if creating training materials.
- Select an active accessible destination project, name the new board and explicitly acknowledge inherited project permissions. Server validates staff session generation, current membership or admin role, project archive state, version, template ID and title. One transaction inserts a new lesson, first page, initial revision and audit record. Templates are generated from fixed server code, without reading existing student scenes, importing assets, links, memberships or guest invitations. Each copy has fresh object IDs; no original master changes. No guest sharing is enabled by this operation. Existing project members retain their normal access, including registered students if assigned.
- On success return to destination project board list and refresh counts/list. If response fails or is ambiguous, prevent further creation in that dialog; inspect destination before reopening and retrying. There is no server idempotency key in this version. No custom master publishing, private scene import, external uploads, PDF worksheet library, visual template thumbnails or inside-editor insertion yet. Existing project listing limit of 200 applies.

## Installation after laptop access resumes
1. First confirm v2.9.24 recovery: 11 migrations Ran, dashboard and existing saved lessons load. The screenshots established successful prior migrations, not successful dashboard recovery. Verify v2.9.25 and v2.9.26 prerequisites (CHECKS/REFERENCE-v2925.md and REFERENCE-v2926.md), including middleware, route includes, backup and two new migrations, expected 13 total if no unrelated migrations. Do not assume every previous patch has been installed. Use the one cumulative package only after reviewing previous exact baseline checks; do not overwrite a divergent controller or route file. Stop services and save/export work, make a fresh verified restorable SQLite backup plus affected source/routes/bootstrap/config. Preserve .env, node_modules and unrelated application files. Never reset the database.
2. If v2.9.26 is installed and verified, compare installed OnlineApp.tsx SHA256 against CHECKS/template-source-scope.txt. If it differs, review/merge before copying. Copy the six files in CHECKS/v2927-changed-files.txt to their matching existing FRONTEND/BACKEND locations; all other source files are cumulative. No Node realtime changes relative to v2.9.26.
3. In existing backend routes/web.php inside PHP add exactly once, preserving all prior includes:
```php
require_once __DIR__.'/liveboard-templates.php';
```
Verify the route registration and web session, CSRF, auth, NoStore, throttling and global LiveBoardAccountSession middleware:
```powershell
php artisan route:clear
php artisan route:list --path=lb/templates -vv
php artisan migrate:status
```
Expect GET lb/templates and POST lb/templates/create. This revision adds no migration. Do not proceed if previous migrations or middleware are missing. For v2.9.25/26 migrations follow their documented backup and migration procedures first.
4. Frontend: `npm run build -- --config vite.online.config.ts`. Restart existing three services using earlier instructions. Hard refresh and sign in as a fictional staff account. Open Resources, select template, choose authorized test project, name, confirm, create and open the resulting board from the project list.

## Required local acceptance tests — not executed here
- All eight templates open with correct positions, readable editable text and native drawing elements. Verify axes, tick labels, circuit symbols and labelling layouts at normal zoom; save, refresh, undo, edit and export. Test that changes never affect another copy or master. The base Scene validator accepts the generated JSON, but Excalidraw rendering/restore and full editor integration have not been exercised here.
- Anonymous/guest/student/disabled/stale-generation requests denied for both routes; tutor cannot create in unauthorized project; archived project and invalid template/version/title/confirmation rejected. CSRF and throttling enforced, no user-provided scene or actor accepted, board count and initial revision correct. Attempt race with membership removal, suspension, archive and concurrent creates; verify DB transaction rollback if revision/audit write fails. Confirm no guest sharing copied or enabled. Check inherited member rights and no private student content in master catalogue.
- Desktop/phone actual sidebar integration, keyboard focus, dialog size, search, no active projects, successful create and error path. Simulated network interruption: inspect destination before retry. Real project list refresh and permission handling. No performance or concurrency guarantees until actual 10-classroom acceptance.
- Rollback this slice by restoring prior OnlineApp and removing new route include/files after reviewing dependencies. Created boards are normal lessons and should remain intact; do not delete them or restore a stale DB just to remove the library. Preserve later work.

## Evidence
41 isolated PHP assertions using the exact base Scene.php from supplied v1.4 archive (including all eight generated scenes and independent IDs); 13 mocked Chromium component checks, reconstructed TypeScript 5.8.3, bundled PHP lint and source scope comparisons. Preview is a rendered mocked component, not the installed application. Initial selector/label issue fixed and test rerun. Full Laravel, actual DB transactions, actual classroom render and physical devices pending. Previous CHECKS entries are historical, not new acceptance evidence.
