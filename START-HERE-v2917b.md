# GMTO LiveBoard v2.9.17b — Dashboard card geometry

Compatible with v2.9.16 and v2.9.17 (same dashboard stylesheet hash). Also compatible with the separate v2.9.17a Hand tool patch. This is an incremental styling patch; it does not install Student Turns, change the board editor, or require migrations.

1. Save your current work. Stop the frontend dev server (Ctrl+C).
2. Back up `src/gmto-dashboard-v2913.css` outside the source tree.
3. Copy the contents of `FRONTEND` into `$HOME\Music\gmto-liveboard-v1.4`, replacing only `src/gmto-dashboard-v2913.css`.
4. Run `npm run build -- --config vite.online.config.ts`. If successful, run `npm run dev -- --config vite.online.config.ts`. Open http://localhost:5173/?online=1 and hard refresh.
5. Check Home, Boards, Projects, Archive and list view. Test one blank board, one saved drawing, a long title and an archived board. Verify card actions remain accessible and previews don't crop. Backend and realtime services can remain running.
6. Rollback: restore the one backed-up stylesheet and restart frontend.

Design: 260 CSS px fixed desktop cards at widths >=1200; 210 CSS px at intermediate widths, with safe narrowing if insufficient space; existing responsive phone grid retained. Preview aspect 16:9, 1px outlines, same reserved caption height and aligned date, status, menu. New board tile matches outer preview area, not the entire card including caption. List thumbnail up to 210px and rows consistent; archive folder borders. No new dependencies.

Verification: 18 grid/list geometry fixture cases across nine viewport sizes, using existing dashboard markup patterns, baseline online.css, patched dashboard CSS and existing mobile CSS in Chromium. This is not the mounted React application; actual build, actions, scene rendering, archive behavior and local integration remain unverified. Screenshots show dummy fixture content only.
