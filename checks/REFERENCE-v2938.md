# GMTO LiveBoard v2.9.38 — Locked Workflow: Internal Performance & Safety
Cumulative staging candidate, 4 December 2026. Baseline: v2.9.37 ZIP SHA-256 954b5882249dcd1358c2ff5339be4b3a18c9a53540eaab676931a07bf77594db. Continue the existing project; do not replace the academic portal.

## Permanent whiteboard design lock (owner instruction)
Preserve the screenshot-approved whiteboard workflow, tools, tool functionality, icons, labels, written text, menus, shortcuts, controls and layout. Do not add, remove, rename or reorganise them. Only internal responsiveness, reliability and explicitly requested readability/visibility refinements are permitted without approval of a new interface. Compare against the approved screenshots before any visual release. This upgrade makes no visual changes whatsoever. The candidate shortcut, PDF dialog and page navigation changes were discarded after the owner's instruction.

## Implemented
- Reuse the previous canonical scene key only for exactly identical raw serialized scenes, when the key is ready. Changed raw scenes still use the original canonicalization and autosave flow.
- Memoize the existing peer-view mapping using the existing participants, current user and page.
- Validate restored PDF image IDs in one scan; preserve all existing import messages and workflow.
- Recheck local draft, page, revision, edit permission, editing/pointer state and server revision immediately after the final server read before installing a prepared PDF. Late edits cannot silently be replaced by that import.
- No new dependencies, database migrations, PHP/API/realtime changes or paid services. All 111 other previous source files unchanged, one modified (OnlineApp.tsx), one added (classroomPerformanceV2938.ts), none removed. Existing JSX, labels, event bindings, controls and 21 cumulative CSS files byte-identical. All prior cumulative upgrades included.

## Verification actually performed
- CHECKS/locked-workflow-v2938.test.mjs: 648 semantic checks passed (exact canonical scene equivalence, repeat and mismatch guards, restored images, final import guard). Synthetic Node benchmark with 3,500 elements, 1,979,876 bytes, 30 identical events: 30 canonicalizations reduced to zero; 624.04ms vs 2.84ms for key-processing alone. Not an application latency, rendering or network benchmark.
- CHECKS/locked-source-v2938.test.py: exact file comparison; reversed five internal edits to establish remaining OnlineApp byte identity. Both manifests and output included.
- Prior visual source checks passed; regenerated synthetic UI fixture is byte-identical SHA-256 59de779dc01d9749ea1de06da0280f0b89546e892be177156e3486df4559f610. This confirms the fixture and source are unchanged; it is NOT an actual screenshot comparison.
- Earlier 16 revision tests, 5 revision source checks and 20 asset delta tests passed. Logs included.
- Chromium, installed TypeScript/Vite dependencies and PHP environment unavailable: no full app build, rendered screenshot comparison, actual drawing latency or live database/API/collaboration tests claimed. Production status remains pending staging verification.

## Staging acceptance (not production)
1. Back up the installed separate LiveBoard, database and asset storage; merge cumulative BACKEND/FRONTEND/REALTIME overlays. Follow earlier migration instructions (17 expected migrations; not independently verified). No new migration in this release.
2. Run the full installed frontend build and all prior backend/realtime acceptance gates.
3. Compare actual screenshots against the approved baseline at 320, 390, 768, 844, 1280 and 1440px widths; test portrait/landscape, role views, every existing toolbar tool and menu, labels, focus, touch and keyboard. Preserve the native editor and original workflow. Use the same fixture and screenshot tooling in CHECKS/REFERENCE-v2937.md.
4. Test consecutive strokes, exactly repeated scene events, undo/redo, tool switching, save/reload, offline/reconnect, simultaneous tutors, page navigation, presenter follow and PDF import. During the final import revision fetch, make a local edit or revoke permission; verify the existing error appears and the existing draft is preserved, then retry after saving/reopening. Also test successful PDF import and restore, missing images and locked assets.
5. Record real-device/browser screenshots and results in the existing development tracker. No live deployment, user-data access or paid service was performed.

Rollback: restore the v2.9.37 OnlineApp.tsx and remove the newly added helper. Do not roll back previous database migrations or delete data.
