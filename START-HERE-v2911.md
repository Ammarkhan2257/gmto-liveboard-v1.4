# GMTO LiveBoard v2.9.11 — Participant Role Menu

Incremental frontend-only patch for v2.9.10. Changes two existing files. No backend, database, dependency, or realtime changes.

1. Save drafts and stop the frontend. Back up `src/BoardPeople.tsx` and `src/gmto-sharing-v299.css`.
2. Copy the contents of FRONTEND into the existing `gmto-liveboard-v1.4` directory, replacing those files only. Do not delete the directory.
3. In the frontend terminal run `npm run build -- --config vite.online.config.ts`; after success run `npm run dev -- --config vite.online.config.ts`. Keep backend and realtime running. Open http://localhost:5173/?online=1 and hard refresh.
4. In a fictional test board, join as a guest from a second browser. In the staff participant avatar menu click Access role. Check left-side options and current effective role checkmark. Change Editor / Reviewer / Reader / Use board default, check permissions in guest session, and verify moderation and removal remain available to staff. Confirm that failed requests do not display a false role change.

The Share dialog's Participants tab retains its existing bounded select; this update changes the avatar menu only. Current effective role is marked, not whether it is an override. Clicking a role explicitly sets the override; Use board default clears it. Role API and backend authorization remain unchanged. Small-window inline submenu fallback tested in an isolated mock with avatars enabled; full mobile layout and mobile participant access are still planned. Live role propagation, security enforcement and Windows build remain pending. CHECKS documents isolated mocked browser checks and TypeScript results; not a live integration test.

Rollback: restore the two backed-up files and rebuild/restart frontend.
