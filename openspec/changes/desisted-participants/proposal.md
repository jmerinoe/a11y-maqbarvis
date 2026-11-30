# Proposal: Record every participant — DES entries for unfinished runs

## Why

The kiosk admin records table (`GET /api/ops/results`) only contains participants who reached an outcome: `completed` runs and explicit `abandoned` ("Me rindo") runs. A participant who walks away mid-run — closes the browser, leaves the kiosk, or navigates back to the experience picker — leaves no trace at all: `sessionStorage` dies with the tab and `router.js` drops the session silently.

For the workshop we need a complete participant log: every registered run that started a timer and never produced an outcome SHALL be recorded as a **desistimiento** (`result: 'desisted'`, badge **DES**), with its elapsed time and end timestamp. These records appear ONLY in the kiosk admin — never in the app ranking or the kiosk board.

## What Changes

### Scope

1. **Open-run registry** — `localStorage['faro-open-runs']`: entries `{ id, user, experienceId, registeredAt, startedAt, lastSeen }` created **at registration** (login submit, when `registeredAt` is stamped on the session), heartbeat-updated every ~15 s, removed when a `completed`/`abandoned` result is submitted. `markTimerStarted` stamps the entry's `startedAt` when the participant presses "Continuar".
2. **DES recording on session drop** — `clearSession()` emits a `desisted` record for the open run first (registered participants only, no recorded outcome). Every session-abandon path funnels through it — including the router's `#/experiences` branch — so no explicit trigger is needed anywhere else.
3. **Sweep on registration** — `registerOpenRun` closes every other open run in the registry as `desisted`. This is what catches participants who closed the tab: the next registrant emits their record.
4. **API** — `POST /api/results` accepts `result: 'desisted'` alongside `completed`/`abandoned`. Ranking endpoints (`GET /api/ranking`, `getRanking`) are unchanged: their `completed|abandoned` filter already excludes `desisted`.
5. **Kiosk admin** — the records table shows a `DES` chip (same pattern as the `DNF` chip) for `result === 'desisted'`; rows keep showing time and end date/time.
6. **Offline parity** — DES records go through `submitResult`, so they persist locally and queue to `faro-results-pending` exactly like any other result.

### Out of scope

- Sessions that pick an experience but never register a name cannot be attributed — no record (there is no `user` to store).
- No changes to ranking ordering, DNF logic, kiosk board rendering, or the give-up flow itself.
- No admin UI to create/edit `desisted` records manually (the add form keeps creating `completed`).
- No server-side detection — everything is derived client-side from the open-run registry.

## How

### Architecture approach

- `apps/experience/src/session/session.js` — new open-run registry (`registerOpenRun`, `closeOpenRun`, `recordDesisted`, `desistOpenSession`) backed by `localStorage['faro-open-runs']` with a module-level heartbeat; `submitResult` removes the matching open run for non-`desisted` results; `markTimerStarted` stamps `startedAt` on the live entry; `clearSession` calls `desistOpenSession` — the single choke point every session drop goes through.
- `apps/experience/src/screens/login.js` — stamps `registeredAt` on the session and calls `registerOpenRun` after successful registration.
- `apps/experience/src/components/experience-timer.js` — unchanged (heartbeat lives in the registry, not the timer).
- `api/src/functions/public.js` — extend the `result` validation set.
- `apps/kiosk/src/admin.js` + `styles.css` — `DES` chip.

### DES record shape

```js
{
  user, experienceId,
  startedAt: <ISO of timer start — or registration time when the timer never started>,
  endedAt:  <ISO of lastSeen>,
  elapsedMs: max(1, endedAt - startedAt),
  result: 'desisted',
}
```

`endedAt` uses `lastSeen` (heartbeat) rather than detection time, so a participant who closed the tab hours earlier still shows approximately when they actually stopped. For registered-but-never-timed participants the elapsed span covers registration → last seen.

### Ordering rule

DES rows have no ranking presence — `getRanking`/`GET /api/ranking` keep filtering `completed|abandoned`. The admin list keeps its current `elapsedMs` ascending sort; DES rows interleave by their duration.

### Testing strategy

- Unit: registry lifecycle (register/touch/close/sweep), DES dedupe (outcome removes the entry so no DES follows), replay sessions never register, `getRanking` still excludes `desisted`.
- Render/router: navigating to `#/experiences` mid-run submits a `desisted` record; ranking screens unaffected.
- API: `results` accepts `desisted`, still rejects unknown values; `ranking` payload unchanged.
- Kiosk: admin table renders the `DES` chip.

### Delivery

Single commit. ~8 files + tests + openspec docs.

## Assumptions

- One participant at a time per kiosk: the sweep closes **all** other open runs at registration time. Two concurrent tabs would produce a spurious DES for the still-running one — accepted for the workshop setup.
- `lastSeen` heartbeat (~15 s) approximates the real end time within that interval; if the tab dies between heartbeats the DES `endedAt` is at most ~15 s stale.
- A participant who abandons via "Me rindo" keeps result `abandoned` (DNF) — DES is only for runs with no recorded outcome.
- Registered-but-never-timed participants produce a DES whose `startedAt` is the registration timestamp — the "time" column then measures how long they stayed, not a run duration.
- Internal value is `result: 'desisted'`; the visible label is `DES` ("Desestimiento").
- Admin list ordering stays `elapsedMs` ascending — DES rows are not grouped separately.

## Risks

| Risk | Mitigation |
|------|------------|
| Duplicate DES for the same run (session drop + sweep) | Registry entry is removed when the DES is submitted; sweep only sees leftover entries |
| Replay runs creating phantom open runs | Replays never pass through login/registration; `registerOpenRun` only fires on successful `registerUserAsync` |
| Offline participant | DES goes through `submitResult` → local save + `faro-results-pending` queue, same as other results |
| Old bundles/API versions | `desisted` is additive; old clients never send it, old rankings never see it (filter-based) |
| `elapsedMs <= 0` validation | A DES with `lastSeen == base` (instant walk-away) clamps `elapsedMs` to ≥ 1 ms |
