# Design: Record every participant — DES entries for unfinished runs

## Current state

- `sessionStorage['faro-session']` holds `{ experienceId, user, startedAt, completedAt, baselineMs, abandoned, ... }`. `markTimerStarted()` stamps `startedAt` on the instructions "Continuar" click; `restoreSessionHud()` remounts the timer after reload while `startedAt && !completedAt`.
- Outcome paths call `submitResult(record)` then `setSession({ ...session, completedAt: endedAt })`:
  - `checkout.js`, `metro.js`, `booking.js` — `result: 'completed'` (first outcome only, guarded by `baselineMs == null && !session.abandoned`).
  - `abandon-dialog.js` `finalizeAbandon()` — `result: 'abandoned'`.
- `router.js` `handleRouteChange()`: reaching `experience-select` with any session does `stopExperienceTimer()` + `clearSession()` — **no record**.
- `localStorage['faro-results']` + `faro-results-pending` persist submitted records; `submitResult` already queues API failures.
- API `POST /api/results` validates `result ∈ {undefined, 'completed', 'abandoned'}`; `GET /api/ranking` and `getRanking` filter `completed || abandoned` — anything else is invisible to rankings for free.
- `GET /api/ops/results` returns **all** result entities unsorted-by-result (sorted by `elapsedMs`); `apps/kiosk/src/admin.js` renders them with a `DNF` chip for `abandoned`.

## Changes by file

### `apps/experience/src/session/session.js`

New registry section:

```js
const OPEN_RUNS_KEY = 'faro-open-runs';
const HEARTBEAT_MS = 15000;
let heartbeatId = null;

// entry: { id, user, experienceId, registeredAt, startedAt, lastSeen }
//   id === registeredAt (Date.now() at login) — stable across startedAt stamps
export function registerOpenRun(session) { /* upsert + sweep stale + start heartbeat */ }
export function closeOpenRun(id) { /* remove; stop heartbeat when empty */ }
export function recordDesisted(entry, fallbackEnd) { /* close + submitResult(desisted) */ }
export function desistOpenSession(session) { /* emit DES for the live session's entry */ }
```

- `registerOpenRun(session)` — called from `login.js` after successful registration (`session.user` + `registeredAt` set). Upserts the live entry, then closes **every other** entry via `recordDesisted` (the sweep that catches closed tabs).
- `sweepDeadOpenRuns()` — boot-time + periodic (30 s) sweep called from `main.js`. Closes entries whose `lastSeen` is older than `STALE_MS` (2× heartbeat = 30 s), skipping the live session's own entry so a mid-run reload never self-reports. Covers the "close tab, nobody registers" case within ~1 min while any app instance stays open.
- `markTimerStarted()` — stamps `session.startedAt` as today, plus the entry's `startedAt` (matched by `id === registeredAt`) and advances `lastSeen` so the recorded end can never precede the timer start when the tab dies before the next heartbeat.
- `submitResult(record)` — after `saveResult(record)`: when `record.result !== 'desisted'`, removes the open-run entry matching `user`+`experienceId`+`startedAt`. DES submissions do NOT re-touch the registry (the entry was already closed).
- `clearSession()` — calls `desistOpenSession(getSession())` before wiping: emits DES when the session has a registered user, a registry entry, and no recorded outcome. This is the **single choke point** — picker navigation, "Nuevo participante", and any future session drop all funnel through it.
- `getRanking` — unchanged; `desisted` is excluded by the existing filter.
- Heartbeat: `setInterval` started by `registerOpenRun`, cleared when the registry empties; each tick writes `lastSeen = Date.now()` on the entry whose `id === getSession().registeredAt` (only the live entry — stale entries keep their real end time).

```js
export function recordDesisted(entry, fallbackEnd = Date.now()) {
  const base = entry.startedAt ?? entry.registeredAt;
  const end = Math.max(entry.lastSeen ?? fallbackEnd, base); // end never precedes start
  closeOpenRun(entry.id);
  return submitResult({
    user: entry.user, experienceId: entry.experienceId,
    startedAt: new Date(base).toISOString(),
    endedAt: new Date(end).toISOString(),
    elapsedMs: Math.max(1, end - base),
    result: 'desisted',
  });
}
```

### `apps/experience/src/screens/login.js`

On successful `registerUserAsync`: `setSession({ ...getSession(), user: result.name, registeredAt: Date.now() })` then `registerOpenRun(getSession())`. The `registeredAt` timestamp doubles as the registry entry id.

### `apps/experience/src/router.js`

**No change** — the `experience-select` branch already calls `clearSession()`, and DES emission lives inside it.

### `apps/experience/src/components/experience-timer.js`

**No change** — the heartbeat is a registry-owned interval, not piggybacked on the timer tick (registered-but-never-timed participants must be covered too).

### `api/src/functions/public.js`

- `results` handler: extend validation to `result ∈ {'completed','abandoned','desisted'}`; pass through unchanged.
- `ranking` handler: **no change** — `desisted` rows are filtered out by the existing `completed || abandoned` check.

### `apps/kiosk/src/admin.js`

- Records row: append ` <span class="admin-des">DES</span>` when `r.result === 'desisted'` (same slot as the DNF chip — mutually exclusive in practice).
- Records section: `Actualizar` button next to the heading re-renders the admin view (no auto-poll — a silent refresh would wipe in-progress edits and steal focus).
- `styles.css`: `.admin-des` chip style mirroring `.admin-dnf` (neutral/muted — DES is informational, not an error).

### Tests

- `apps/experience/src/tests/desisted-participants.test.js` (new):
  - `registerOpenRun` creates the entry at login; heartbeat updates `lastSeen` for the live entry only.
  - `markTimerStarted` stamps the entry's `startedAt`.
  - `submitResult` with `completed`/`abandoned` removes the open run; `desisted` does not.
  - Sweep emits one `desisted` record per stale entry with `endedAt = lastSeen`, `elapsedMs` clamped ≥ 1; never-started entries use `registeredAt` as base.
  - `clearSession` emits DES for a registered session with no outcome; completed/abandoned sessions emit nothing.
  - `getRanking` local path never returns `desisted` rows.
- `api/tests` (new handler test): `results` accepts `desisted`, rejects unknown values (`@azure/functions` mocked to capture handlers, same fake table layer as `table.test.js`).
- `apps/kiosk/src/tests/kiosk.test.js` (extend): admin table renders `DES` chip for `result === 'desisted'`.

## Accessibility

No new interactive elements — the DES chip is a static `<span>` like `admin-dnf`. No i18n keys needed (the badge is a fixed abbreviation, same as `DNF`).

## Edge cases

| Case | Result |
|------|--------|
| Tab closed mid-run | Open-run entry survives in `localStorage`; emitted by the periodic/boot sweep (dead >30 s while an app instance is open) or at the next registration → DES with `endedAt = lastSeen` |
| Tab closed before first heartbeat | `lastSeen` clamps to `startedAt` → `endedAt` never precedes the start |
| Registered, walked away on instructions (never pressed Continuar) | Entry has `startedAt: null` → DES uses `registeredAt` as base |
| Back to picker mid-run | `clearSession()` emits DES (router unchanged) |
| "Nuevo participante" after a recorded outcome | `clearSession()` finds outcome flags → no DES |
| Reload mid-run | Session + registry entry persist; run continues normally |
| "Me rindo" then later sweep | `abandoned` result removed the registry entry at submit → no DES |
| Completed run then "Repetir misión" | Replay never re-registers → no phantom run |
| Same name re-registered in another experience | Its own entry; unaffected (entries are per id) |
| API offline | DES queued via `faro-results-pending` like any result |
| `lastSeen` missing (pre-heartbeat instant close) | `endedAt` falls back to detection time; `elapsedMs` clamps ≥ 1 ms |

## Test plan

- `npm test` green across `apps/experience`, `apps/kiosk`, `api` workspaces.
- `npm run build` green.
- Manual: start a run, close the tab, start a new run as another participant → admin shows the first as `DES` with time + end timestamp.
