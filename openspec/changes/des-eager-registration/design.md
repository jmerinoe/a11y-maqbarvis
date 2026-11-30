# Design: Eager DES record at registration, updated on close

## Current state

- `registerOpenRun` only writes the localStorage entry — no record is submitted until `recordDesisted` (sweep/clearSession) inserts a `desisted` row, or the run ends with `completed`/`abandoned`.
- `submitResult(record)` → `saveResult` (local append) + `apiSubmitResult` (POST) + `closeOpenRunByRecord` for non-DES.
- `closeOpenRunByRecord` matches a record to its open-run entry by `user + experienceId + (entry.startedAt ?? entry.registeredAt) === record.startedAt`.
- API `createResult` always inserts (rowKey = reversed-timestamp + uuid fragment); `updateResult(pk, rk, fields)` exists (Merge) but is admin-only.

## Changes by file

### `apps/experience/src/session/session.js`

- `registerOpenRun(session)` — after the entry upsert, submit the eager DES:

```js
submitResult({
  user: session.user,
  experienceId: session.experienceId,
  startedAt: new Date(session.registeredAt).toISOString(),
  endedAt: new Date(session.registeredAt).toISOString(),
  elapsedMs: 1,            // renders 00:00; satisfies elapsedMs > 0
  result: 'desisted',
});
```

  `submitResult` skips `closeOpenRunByRecord` for `desisted` already — the live entry survives.

- `submitResult(record)` — for non-`desisted` records, find the open-run entry via the same predicate as `closeOpenRunByRecord`; when found, set `record.supersedesStartedAt = new Date(entry.registeredAt).toISOString()` before `saveResult` + `apiSubmitResult`. Then close the entry as today.

- `saveResult(record)` — upsert:

```js
const key = record.supersedesStartedAt ?? record.startedAt;
const idx = results.findIndex((r) =>
  r.user === record.user && r.experienceId === record.experienceId && r.startedAt === key);
const { supersedesStartedAt, ...clean } = record;
if (idx === -1) results.push(clean); else results[idx] = { ...results[idx], ...clean };
```

  (The flag is transport metadata — strip it before persisting.)

### `api/src/lib/table.js`

- `findResultByRun(experienceId, user, startedAt)` — `listEntities` on the results partition filtered by `user === X && startedAt === Y`; returns the entity or `null`.

### `api/src/functions/public.js` — `results` handler

```
validate supersedesStartedAt (optional string)
if supersedesStartedAt:
    e = findResultByRun(experienceId, user, supersedesStartedAt)
    if e: updateEntity(pk, rk, {user, startedAt, endedAt, elapsedMs, routeMinutes, appointmentAt, result}) → 200
e = findResultByRun(experienceId, user, startedAt)
if e: updateEntity same fields → 200        // sweep re-post updates the eager DES row
else: createResult(...) → 201               // unchanged insert path
```

Merge-update overwrites every provided field; absent optional metrics (routeMinutes/appointmentAt) are set to `null` so a converted DES row carries the outcome's metrics cleanly.

### `apps/kiosk/vite.config.js` (dev API)

Mirror the two rules: `supersedesStartedAt` find-and-update, then upsert by `(experienceId, user, startedAt)`.

### Tests

- `desisted-participants.test.js` — reworked expectations:
  - registration now emits the eager DES (`elapsedMs: 1`, `endedAt = startedAt`) in `faro-results`;
  - sweep/clearSession **updates** that row in place (still 1 row, `endedAt` advances, elapsed grows);
  - a `completed` submit converts the DES row → 1 row, `result: 'completed'`, timer-based times;
  - stale entries without an eager row still get an inserted DES.
- `api/tests/results-validation.test.js` — upsert update on same key; `supersedesStartedAt` conversion; 400 on unknown result; ranking exclusion.

## Accessibility

No UI changes in this change (admin already renders/updates DES rows).

## Edge cases

| Case | Result |
|------|--------|
| Register then close tab | Eager DES exists at 00:00; sweep upsert updates elapsed/endedAt to lastSeen |
| Register → Continuar → finish | Outcome + `supersedesStartedAt` converts the DES row into `completed` with timer times |
| Register → "Me rindo" | Same conversion → `abandoned` (DNF chip) |
| Register → back to picker | `clearSession` upsert updates the eager row's elapsed |
| Session predating this change | No eager row — sweep upsert inserts (backwards compatible) |
| Replay after outcome | Replays never register → no eager row, no supersedes → plain insert |
| Offline queue | DES post + outcome post replay in order as upserts — deterministic final state |
| `elapsedMs: 1` | Min valid value, displays `00:00` |
