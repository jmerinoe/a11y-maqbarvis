# Verify Report: Record every participant — DES entries for unfinished runs

Date: 2026-11-30

## Automated verification

| Workspace | Command | Result |
|-----------|---------|--------|
| apps/experience | `npm test` | 25 files, 250 tests — pass |
| apps/kiosk | `npm test` | 2 files, 26 tests — pass |
| api | `npm test` | 2 files, 12 tests — pass |
| root | `npm run build` | vite build green for both apps |

## Requirement coverage

| REQ | Covered by | Status |
|-----|-----------|--------|
| REQ-930-01 Open-run registry | `registerOpenRun`, heartbeat; tests: entry creation, live-only `lastSeen` | ✅ |
| REQ-930-02 Cleanup on outcome | `closeOpenRunByRecord` in `submitResult`; test: completed/abandoned removes, desisted does not | ✅ |
| REQ-930-03 DES on session drop | `desistOpenSession` inside `clearSession`; tests: DES emitted for open session, nothing for outcome/anonymous sessions | ✅ |
| REQ-930-04 Sweep on registration | `registerOpenRun` closes other entries; tests: stale → `desisted`, own entry kept | ✅ |
| REQ-930-05 Record shape | `recordDesisted`; tests: base = `startedAt ?? registeredAt`, `endedAt = lastSeen`, `elapsedMs ≥ 1` | ✅ |
| REQ-930-06 API contract | `public.js` validation; tests: `desisted` 201, `cheated` 400 | ✅ |
| REQ-930-07 Admin display | `admin.js` + `.admin-des`; kiosk test: `DES` chip renders | ✅ |
| REQ-930-08 Ranking exclusion | unchanged filters; tests: `getRanking` and `GET /api/ranking` exclude `desisted` | ✅ |

## Manual verification (suggested)

1. Start a run as "Ana", close the browser tab mid-run.
2. Register "Belén" → admin records show Ana's `DES` row with elapsed time and end ≈ last-seen.
3. Register "Carlos", close the tab on the instructions screen → next registration sweeps a `DES` (base = registration time).
4. Confirm no `DES` row ever appears on the kiosk board or app ranking.
