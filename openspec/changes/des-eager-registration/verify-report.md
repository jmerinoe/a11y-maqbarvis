# Verify Report: Eager DES record at registration, updated on close

Date: 2026-11-30

## Automated verification

| Workspace | Command | Result |
|-----------|---------|--------|
| apps/experience | `npm test` | 25 files, 254 tests — pass |
| apps/kiosk | `npm test` | 2 files, 34 tests — pass |
| api | `npm test` | 2 files, 14 tests — pass |
| root | `npm run build` | vite build green for both apps |

## Requirement coverage

| REQ | Covered by | Status |
|-----|-----------|--------|
| REQ-990-01 Eager DES at registration | `registerOpenRun` posts `desisted` @ `registeredAt`, `elapsedMs: 1`; test: row at 00:00 right after login | ✅ |
| REQ-990-02 Upsert on result submission | `saveResult` local upsert by `(user, exp, key)`; API `findResultByRun` + Merge; dev API mirrored; tests: in-place update | ✅ |
| REQ-990-03 Time update on close | `recordDesisted` reposts `elapsedMs`/`endedAt = lastSeen` with `supersedesStartedAt`; sweep remains the trigger (option A); test: single row advances | ✅ |
| REQ-990-04 Outcome conversion | `submitResult` attaches `supersedesStartedAt`; API converts eager row → outcome (`200`, one row); tests both layers | ✅ |
| REQ-990-05 Ranking exclusion | `completed|abandoned` filters unchanged; tests: DES absent from `getRanking` + `/api/ranking` | ✅ |

## Bug found & fixed during implementation

- `recordDesisted` initially reposted DES rows without `supersedesStartedAt`: for timed runs `startedAt` is the timer start while the eager row is keyed by `registeredAt`, so the update would have inserted a second DES row. The repost now carries the flag (T1.4).
- API update path returned `{ jsonBody }` without `status` — Azure defaults to 200 but the explicit `status: 200` keeps the contract clear.

## Manual verification (suggested)

1. http://localhost:5173/ — register a participant → http://localhost:5174/kiosko/#/admin (PIN `1234`), press **Actualizar** → the DES row appears at `00:00` immediately.
2. Close the tab → keep the app open on another tab / reopen it → within ~30 s the sweep updates the same row with the real elapsed/end.
3. Complete or give up a run → the DES row converts to `completed`/`abandoned`; no leftover DES duplicate.
4. Ranking (board + app) shows no DES rows.
