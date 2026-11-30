# Proposal: Eager DES record at registration, updated on close

## Why

Today a `desisted` record only materializes when something detects the dead run (next registration, boot/periodic sweep, `clearSession`). The admin table therefore shows nothing for a run in progress and lags behind reality.

New model: **the DES record is created eagerly at registration** — the participant appears in the admin records table immediately with `DES` and time `00:00`. From then on the same row is **updated in place**: closing the browser updates its elapsed time (via the sweep), and reaching an outcome **converts it** to `completed`/`abandoned` — one record per participant run, never a DES orphan plus a duplicated outcome row.

## What Changes

### Scope

1. **Eager DES at login** (`session.js` `registerOpenRun`) — submit `{ startedAt: endedAt: registeredAt, elapsedMs: 1, result: 'desisted' }` right after registering. The admin shows the participant instantly with time 00:00.
2. **Upsert semantics** — `POST /api/results` becomes an upsert keyed on `(experienceId, user, startedAt)`: an existing entity is updated instead of duplicated; the sweep's `recordDesisted` re-posts the same key and **updates elapsed/endedAt** (browser-close case). The local `saveResult` path mirrors the same upsert so offline behavior is identical.
3. **Outcome conversion** — `submitResult` for `completed`/`abandoned` attaches `supersedesStartedAt` (the run's `registeredAt`): the API updates the DES entity into the real outcome (new `startedAt` = timer start, real `elapsedMs`, new `result`). No delete needed; no duplicate rows.
4. **DES still invisible to rankings** — unchanged (`completed|abandoned` filter).

### Out of scope

- `sendBeacon` at tab close (the sweep still performs the close-time update; the eager row makes the participant visible immediately regardless).
- Live elapsed updates during the run — the row shows 00:00 until close or outcome, per spec.

## How

### Client (`apps/experience/src/session/session.js`)

- `registerOpenRun`: after upserting the registry entry, `submitResult` the eager DES record (`elapsedMs: 1` — displays 00:00 and satisfies the >0 API validation).
- `submitResult`: for outcome records, resolve the matching open-run entry (same lookup as `closeOpenRunByRecord`) and add `supersedesStartedAt: <ISO of entry.registeredAt>` to the payload before local save + API post.
- `saveResult`: upsert by `(user, experienceId, startedAt)`; if `supersedesStartedAt` is present, update the row at that key and clear the flag.
- `recordDesisted`/`sweep`/`clearSession`: unchanged call sites — the re-posted `desisted` payload with `startedAt = registeredAt` lands on the eager row by upsert.

### API (`api/src/functions/public.js` + `api/src/lib/table.js`)

- `results` handler: validate optional `supersedesStartedAt`; on it, `findResultByRun(experienceId, user, supersedesStartedAt)` → `updateEntity` with the full record (including the new `startedAt`); else upsert by natural key `(experienceId, user, startedAt)` → update or create.
- `table.js`: `findResultByRun(experienceId, user, startedAt)` — partition scan filtered by `user` + `startedAt` (small table).

### Dev API (`apps/kiosk/vite.config.js`)

Mirror both rules in the in-memory store so local validation matches prod.

### Testing strategy

- Experience tests reworked: registration emits the eager DES row; sweep updates it in place (still one row, elapsed grows); outcome converts it (one row, `completed`, real times); never-timed close uses `registeredAt` base; replay unaffected.
- API tests: upsert on same key updates; `supersedesStartedAt` converts a DES row; unknown `result` still 400; ranking excludes `desisted`.
- Pending-queue order safety: DES post then outcome post replay as upserts in order.

### Delivery

Single commit. session.js + login/test updates + API handler/table + dev API + openspec docs.

## Assumptions

- `elapsedMs: 1` is the "00:00" placeholder — passes validation and renders `00:00`.
- Upsert key `(experienceId, user, startedAt)` is unique in practice (ms timestamps); `supersedesStartedAt` links the outcome to the eager row when `startedAt` differs (timer start vs registration).
- Old sessions (created before this feature, no eager row) still work: the sweep upsert inserts when nothing matches.

## Risks

| Risk | Mitigation |
|------|------------|
| Duplicate row if upsert key misses | Sweep/outcome both carry explicit keys; worst case is a second row, admin-deletable |
| Offline DES + outcome ordering | Pending queue replays in order; both ops are upserts — last write wins deterministically |
| Old bundles mixing with new API | Insert-path upsert is additive; old clients never send `supersedesStartedAt` |
