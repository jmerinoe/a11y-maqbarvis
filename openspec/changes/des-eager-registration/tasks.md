# Tasks: Eager DES record at registration, updated on close

## M1 — Experience app

- [x] T1.1 `session.js` `registerOpenRun`: submit eager DES (`elapsedMs: 1`, `startedAt = endedAt = registeredAt`)
- [x] T1.2 `session.js` `saveResult`: upsert by `(user, experienceId, startedAt)` honoring `supersedesStartedAt`; strip the flag before persisting
- [x] T1.3 `session.js` `submitResult`: attach `supersedesStartedAt` (entry's `registeredAt`) on outcome records
- [x] T1.4 `session.js` `recordDesisted`: attach `supersedesStartedAt = registeredAt` so timed-run reposts update the eager row (keyed by registration) instead of inserting a second row

## M2 — API

- [x] T2.1 `table.js`: `findResultByRun(experienceId, user, startedAt)`
- [x] T2.2 `public.js` `results`: `supersedesStartedAt` conversion → else upsert by natural key → else insert
- [x] T2.3 `vite.config.js` dev API: mirror both rules

## M3 — Verification & docs

- [x] T3.1 `desisted-participants.test.js` rework: eager row on login, in-place updates, outcome conversion
- [x] T3.2 `results-validation.test.js`: upsert update, supersedes conversion, ranking exclusion
- [x] T3.3 `npm test` + `npm run build` green (254 + 34 + 14 tests)
- [x] T3.4 `apply-progress.md` + `verify-report.md`
