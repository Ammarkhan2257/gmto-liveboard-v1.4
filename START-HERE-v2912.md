# GMTO LiveBoard v2.9.12 — Participant Role Menu & Header Alignment

Combined frontend-only incremental patch for v2.9.10 or v2.9.11. Includes all v2.9.11 participant avatar role-menu changes and a header stylesheet correction. Do not install both ZIPs. No backend/database/realtime/dependency changes.

1. Save drafts, stop frontend, back up the three existing source files listed in FRONTEND/src.
2. Copy contents of FRONTEND into the existing gmto-liveboard-v1.4 folder, replacing files only. Do not delete the folder.
3. Run `npm run build -- --config vite.online.config.ts`, then `npm run dev -- --config vite.online.config.ts` after success. Leave backend and realtime running. Open http://localhost:5173/?online=1 and hard refresh.
4. Verify title is centered above the primary tools for staff and all guest roles. Resize window, join/leave guests, test long names, click rename, and confirm no overlap with save or sharing controls. On narrow screens the header actions occupy a separate row; the broader responsive redesign remains pending.
5. Test role submenu (Editor, Reviewer, Reader, Use board default), moderation and removal. Share dialog's Participants tab retains the existing bounded selector.

The prior role-menu isolated checks are retained; the new alignment tests used representative DOM and production CSS in Chromium at 11 widths, not a full mounted application or live Laravel session. Local build and integration tests remain required. Rollback by restoring the three backed-up files.
