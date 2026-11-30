# Apply Progress: Record every participant — DES entries for unfinished runs

Applied 2026-11-30. Single milestone per module; all tasks completed.

## M1 — Registry & DES recording (experience app)

- T1.1 `session.js` — `faro-open-runs` registry in localStorage with `{ id, user, experienceId, registeredAt, startedAt, lastSeen }` entries; module heartbeat (15 s) refreshes `lastSeen` on the live entry only. `registerOpenRun` upserts + sweeps stale entries as `desisted`. `recordDesisted` builds the record (`startedAt` = timer start or registration time, `endedAt` = lastSeen, `elapsedMs` clamped ≥ 1) via `submitResult`.
- T1.2 `login.js` — stamps `registeredAt` on the session and calls `registerOpenRun` after successful registration.
- T1.3 `markTimerStarted` — stamps `startedAt` on the live registry entry.
- T1.4 `submitResult` — `closeOpenRunByRecord` removes the entry for `completed`/`abandoned` records (matched by user + experience + startedAt); `desisted` submits leave the registry alone.
- T1.5 `clearSession` — calls `desistOpenSession` first: the single choke point every session drop funnels through (picker navigation, "Nuevo participante", any future drop). Router untouched.
- T1.6 `sweepDeadOpenRuns` — closes entries stale >30 s (2× heartbeat), skipping the live session's own entry. Called at `main.js` boot + every 30 s, so a dead run emits its DES without waiting for a login.
- T1.7 Clamps — `markTimerStarted` advances `lastSeen` to ≥ `startedAt`; `recordDesisted` clamps `endedAt ≥ startedAt`. Fixes `elapsedMs:1`/`endedAt<startedAt` records when a tab dies between "Continuar" and the first heartbeat.

## M2 — API

- T2.1 `public.js` — `result` validation extended to `{'completed','abandoned','desisted'}`; `ranking` unchanged (existing filter already excludes `desisted`).

## M3 — Kiosk admin

- T3.1 `admin.js` — `DES` chip rendered for `result === 'desisted'` rows, same slot as `DNF`.
- T3.2 `styles.css` — `.admin-des` amber chip, `.admin-dnf` kept for abandoned.
- T3.3 `admin.js` — `Actualizar` button in the records section re-fetches and re-renders the view (manual refresh only — a silent poll would wipe in-progress edits and steal focus).

## M4 — Verification & docs

- T4.1 `desisted-participants.test.js` (new, 9 tests) — registration + sweep, never-timed base, startedAt stamping, outcome cleanup, clearSession DES, heartbeat isolation, ranking exclusion.
- T4.2 `api/tests/results-validation.test.js` (new, 3 tests) — `@azure/functions` mocked to capture handlers; desisted accepted, unknown values 400, ranking excludes desisted.
- T4.3 `kiosk.test.js` — `DES` chip render test added.
- T4.4 `npm test` + `npm run build` — green across all three workspaces.
