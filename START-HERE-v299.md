# GMTO LiveBoard v2.9.9 — Sharing & Role Interface

Incremental FRONTEND-ONLY update for the installed v2.9.8 (with v2.9.7 guest routes and migration already installed). Seven source files. No dependency changes, backend changes, database changes, or realtime service changes. Do not use this as a complete standalone frontend or install over earlier releases.

## Installation (Windows VS Code)
1. Finish saving any boards, export unsaved drafts, stop the frontend dev server with Ctrl+C. Leave the PHP and realtime services running if healthy.
2. Back up the six existing source files in FRONTEND/src (BoardPeople.tsx, GuestShareSettings.tsx, WhiteboardControls.tsx, OnlineApp.tsx, BoardMiniMap.tsx, RemotePointers.tsx) outside the active frontend folder. The new CSS file is additive.
3. Copy the contents of FRONTEND into C:\Users\engr2\Music\gmto-liveboard-v1.4 and replace matching files. No deleting src, node_modules, backend, database or older release files.
4. Frontend terminal:
   cd "$HOME\Music\gmto-liveboard-v1.4"
   npm run build -- --config vite.online.config.ts
   If the build passes:
   npm run dev -- --config vite.online.config.ts
5. Open http://localhost:5173/?online=1 and Ctrl+Shift+R. Test with fictional boards and separate browser profiles. If backend is stopped, restart it using the previously working PHP TEMP/TMP commands and port 8000. If realtime is stopped, run node --env-file=.env server.mjs in gmto-liveboard-v1.5-realtime.

## Changes
- Compact sharing layout: switch for link access, inline default role, collapsed expiry and link rotation, conditional masked password entry, locally generated random password, copy new password only, explicit save feedback, clipboard fallback, discard confirmation when leaving dirty settings. Existing share API is reused. No stored password retrieval. Changing role alone sends no password/expiry changes; backend policy remains unchanged.
- Participant rows have a flexible name column, constrained role selector, responsive remove action. No visual-only registered-account role selector: existing account assignment is project-scoped and admin-controlled.
- Reviewer and Reader use the existing GMTO outline icons and toolbar layout, with safe menus and navigation. Reader gets hand only in the central tool group. Reviewer has hand/select/pen/text and save. Existing guest API enforcement is unchanged; no new reviewer permissions. Role changes/reinstalls attempt to retain the viewport on the same page. Guest header uses the authorized lesson title, without exposing the project name.
- Minimap peer outlines dashed for separation, local-user legend, cursor labels flip near edges. Polling remains; this is not realtime cursor streaming.

## Checks
The included results are from a reconstructed frontend and mocked browser/editor API. 13 browser checks passed; global TypeScript check passed. No full installed Windows production build, actual Laravel session or real two-browser integration was performed. Test role switching, pen/text save, reader direct API denial, guest link and password persistence/revocation, long names, copy-link fallback, minimap/cursor overlap, guest join/leave notifications and viewport restoration on a fictional board before approving the candidate. QR generation, device pairing, individual registered-account board grants, staff delegation, guest WebSocket auth, and continuous realtime cursor updates are deferred. Existing assigned accounts still have project scope. Do not deploy to actual student boards until board isolation, permission and revocation tests pass.

## Rollback
Stop frontend, restore the six backed-up files; remove only the newly added gmto-sharing-v299.css. Rebuild and restart with the online config. Backend and database remain unchanged.
