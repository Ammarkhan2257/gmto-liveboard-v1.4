# GMTO LiveBoard v2.9.16 — Phone classroom focus and recovery
Candidate, cumulative frontend patch for installed v2.9.10+ and the corresponding existing backend/realtime services. Supersedes v2.9.15, includes v2.9.12–15. 12 source files, not a full replacement application. Only five files differ from v2.9.15: OnlineApp.tsx, WhiteboardControls.tsx, useModeration.ts (previously supplied in v2.9.10), phoneClassroom.ts and gmto-classroom-v2916.css (new). No new dependencies, backend, database or realtime changes. Keep all other source files.

## Phone changes
- Follow presenter uses reported presenter viewport size, current presenter center and moderation zoom to fit more of the taught area on the phone. Defaults to Fit; tap Actual size to match presenter zoom; tap Fit view to return. Explore/Follow remain existing actions. If no matching participant view is available, existing exact zoom is used. Presence is sampled and may lag; fit respects the engine minimum zoom (0.1), so very large views may not fully fit. No question-specific targeting.
- Existing phone teaching-focus action now reduces header/menu clutter while clean and ready, with a dedicated Exit focus control. Unsaved, busy, error, blocked, offline or large-panel conditions restore normal header/menu. Reader access remains read-only; no new editing privilege.
- Phone connection notice distinguishes browser offline and connection error; Retry uses the existing guarded save/poll (current page only); export draft available when edits remain unsaved. Existing operation ID/revision/permission guards retained. No new local-storage cache, no guaranteed recovery after tab close, no offline editing guarantee. Existing autosave retry is not replaced. A successful clean poll can restore the phone save status. Browser online status is not proof the server is reachable.
- Scope: <=600 CSS pixels or touch-primary landscape <=1000 wide and <=500 high. Narrow desktop windows may qualify. Other viewports use previous zoom and CSS. No change to permissions or role assignments. Raise hand, request editing and temporary Your Turn are deferred pending authenticated backend events and live tests; no fake controls.

## Installation later (no action needed now)
Stop frontend, save/export unsaved drafts, back up affected source files outside application. Verify v2.9.10 baseline plus corresponding backend/realtime updates before installing. Copy contents of FRONTEND into `$HOME\Music\gmto-liveboard-v1.4`, replace matching files only. Do not delete existing folders, node_modules, backend, .env, database or vendor. Then in frontend PowerShell:
```powershell
cd "$HOME\Music\gmto-liveboard-v1.4"
npm run build -- --config vite.online.config.ts
npm run dev -- --config vite.online.config.ts
```
Run dev only after build succeeds. Open http://localhost:5173/?online=1, with existing backend and realtime services running. For phone testing use controlled test environment, not publicly exposed development servers; localhost works only on host.

## Validation and limitations
Reconstructed frontend TypeScript passed with global tsc 5.8.3 and archived dependency typings. 17 logic test groups and 8 Chromium static CSS fixture cases passed. Not actual UI interaction, real browser rendering of the full app, real PHP/WebSocket or physical touchscreen tests. Full Windows/Vite build and cross-device permission verification pending. Test both role-specific phone docks, fit/actual size, explore and re-follow, rotation, presenter handoff, clean/dirty focus, network interruption and recovery with concurrent edits, and draft export before refresh. Test with fictional data. Verify desktop/tablet regressions in the actual app; do not deploy until accepted.

## Reproduce pure logic tests (from project root)
```powershell
npx tsc src/phoneClassroom.ts --target es2020 --module commonjs --outDir "$env:TEMP\gmto-v2916-tests" --skipLibCheck
Copy-Item <path-to-CHECKS>\phone-classroom-test.cjs "$env:TEMP\gmto-v2916-tests\test.cjs"
node "$env:TEMP\gmto-v2916-tests\test.cjs"
```
Replace placeholder with actual extracted CHECKS path. If a package.json with type=module exists in the temporary test directory, use a new empty temporary test directory.

Rollback: restore the backed up OnlineApp.tsx, WhiteboardControls.tsx and useModeration.ts and all other overwritten files; remove new files that did not exist in your baseline. No DB rollback needed.
