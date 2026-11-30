# Tasks: Record every participant — DES entries for unfinished runs

## M1 — Registry & DES recording (experience app)

- [x] T1.1 `session.js`: `faro-open-runs` registry — `registerOpenRun`, `closeOpenRun`, `recordDesisted`, `desistOpenSession`; heartbeat `lastSeen` (~15 s, live entry only)
- [x] T1.2 `login.js`: stamp `registeredAt` on the session and call `registerOpenRun` after successful registration (sweeps stale entries → DES)
- [x] T1.3 `markTimerStarted`: stamp `startedAt` on the live registry entry
- [x] T1.4 `submitResult`: remove matching open-run entry for `completed`/`abandoned` records
- [x] T1.5 `clearSession`: emit DES via `desistOpenSession` for open sessions with no outcome (single choke point — router untouched)
- [x] T1.6 `sweepDeadOpenRuns` + `main.js` boot/periodic sweep: close dead entries (>30 s stale) without waiting for a login; live-session entry protected for reload
- [x] T1.7 `markTimerStarted`/`recordDesisted` clamps: `lastSeen` advances at timer start and `endedAt` never precedes `startedAt` (pre-heartbeat close)

## M2 — API

- [x] T2.1 `public.js` `results`: accept `result: 'desisted'`; ranking unchanged (filter already excludes it)

## M3 — Kiosk admin

- [x] T3.1 `admin.js`: `DES` chip for `result === 'desisted'` rows
- [x] T3.2 `styles.css`: `.admin-des` chip style
- [x] T3.3 `admin.js`: `Actualizar` button re-renders the records table (manual refresh — no auto-poll, would wipe edits)

## M4 — Verification & docs

- [x] T4.1 `desisted-participants.test.js`: registry lifecycle, sweep, picker-exit DES, no DES after outcome, replay exclusion, ranking exclusion
- [x] T4.2 API tests: `desisted` accepted, unknown values rejected, ranking excludes it
- [x] T4.3 Kiosk test: `DES` chip rendering
- [x] T4.4 `npm test` + `npm run build` green across workspaces
- [x] T4.5 `apply-progress.md` + `verify-report.md`
