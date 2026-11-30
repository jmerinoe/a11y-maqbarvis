# Apply Progress: Eager DES record at registration, updated on close

Applied 2026-11-30. Three milestones; all tasks completed.

## M1 — Experience app

- T1.1 `session.js` `registerOpenRun` — after sweeping stale entries it submits the eager DES row: `startedAt = endedAt = registeredAt` (ISO), `elapsedMs: 1`, `result: 'desisted'`. The participant lands in the records table at login showing 00:00.
- T1.2 `session.js` `saveResult` — upsert: matches `(user, experienceId, startedAt)` where the key is `record.supersedesStartedAt ?? record.startedAt`; a hit merges `clean` fields into the existing row, a miss appends. `supersedesStartedAt` is stripped before persisting (local + `faro-results-pending` replays keep the raw record for the API).
- T1.3 `session.js` `submitResult` — for non-desisted records it resolves the open-run entry via `findOpenRunByRecord` and attaches `supersedesStartedAt = registeredAt` (ISO) so the outcome converts the eager row instead of appending a duplicate; then `closeOpenRunByRecord` as before.
- T1.4 `session.js` `recordDesisted` — the repost also carries `supersedesStartedAt = registeredAt`: for timed runs `startedAt` is the timer start while the eager row is keyed by registration — without the flag the update would insert a second row instead of updating in place.

## M2 — API

- T2.1 `api/src/lib/table.js` — `findResultByRun(experienceId, user, startedAt)` scans the experience partition for an entity matching user + startedAt.
- T2.2 `api/src/functions/public.js` `results` handler — payload validation accepts `supersedesStartedAt` (string). Upsert loop over `[supersedesStartedAt, startedAt]`: first hit → `updateResult` Merge with the full field set (`routeMinutes`/`appointmentAt` default to `null` so conversion clears metrics the outcome doesn't carry) → `200`; miss → `createResult` → `201`.
- T2.3 `apps/kiosk/vite.config.js` dev API — `POST /api/results` mirrors both rules against the in-memory store (find by supersedes then natural key → merge + 200, else insert + 201).

## M3 — Verification & docs

- T3.1 `desisted-participants.test.js` — reworked for the eager model: registration yields `[stale DES, eager DES@00:00]`; outcome converts the single row in place; `clearSession` updates the eager row (timed → `startedAt` moves to timer start; never-timed → stays at registration); boot sweep inserts rows for entries with no eager record. `ranking-window.test.js` self-rows case now uses distinct `startedAt` per run (same key legitimately upserts).
- T3.2 `api/tests/results-validation.test.js` — fake table client gains `updateEntity` (Merge); new `upsert` describe: repost updates in place (`200`, one row), `supersedesStartedAt` converts eager DES → `completed` (`200`, one row). Ranking exclusion test unchanged.
- T3.3 `npm test` — 254 + 34 + 14 green; `npm run build` green.
- T3.4 This file + `verify-report.md`.

## Design notes confirmed during implementation

- Option A honored: the sweep (30 s periodic / boot / next registration) remains the update mechanism — no heartbeat-post.
- Rankings never show DES: existing `completed|abandoned` filters in `getRanking` (app), `/api/ranking` (API) and the kiosk board unchanged.
- Offline: `faro-results-pending` replays posts in order — eager DES first, update/conversion second — and the server upsert makes replays idempotent.
- Pre-existing sessions without an eager row still get one inserted by the sweep (natural-key upsert miss → insert).
