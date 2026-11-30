# Spec: Eager DES record at registration, updated on close

## Purpose

Every registered participant SHALL have a results row from the moment of registration: created as `result: 'desisted'` with elapsed `00:00`, updated in place when the browser closes (elapsed time), and converted to the real outcome when the run finishes. `desisted` rows SHALL remain invisible to rankings.

## Requirements

### REQ-990-01: Eager DES at registration
After a successful registration, the app SHALL submit a result `{ result: 'desisted', startedAt: endedAt: registeredAt, elapsedMs: 1 }` so the participant appears in the admin records table immediately with a `DES` chip and time `00:00`.

### REQ-990-02: Upsert on result submission
Submitting a result SHALL update in place any existing row matching `(user, experienceId, startedAt)` instead of appending a duplicate — in the API (`POST /api/results`) and in the local `faro-results` fallback alike.

### REQ-990-03: Time update on close
When a dead run is closed as `desisted` (sweep or `clearSession`), the re-posted record SHALL update the eager row's `endedAt`/`elapsedMs` (endedAt = lastSeen) — one row per run.

### REQ-990-04: Outcome conversion
A `completed`/`abandoned` submission for a run that has an eager DES row SHALL update that row in place — setting `result`, real `startedAt` (timer start), `endedAt` and `elapsedMs` — via the `supersedesStartedAt` link. No DES orphan row SHALL remain.

### REQ-990-05: Ranking exclusion
`desisted` rows SHALL NOT appear in the app ranking or the kiosk board (unchanged).

## Scenarios

### Scenario: Registration shows the participant instantly
- **Given** "Ana" registers at 10:00
- **When** the admin opens the records table
- **Then** a row `Ana · DES · 00:00` exists (elapsed 1 ms)

### Scenario: Closing the browser updates the time
- **Given** Ana's eager DES row exists and her tab dies at ~10:04
- **When** a sweep (periodic or next registration) runs
- **Then** the same row is updated to `endedAt ≈ 10:04`, `elapsedMs ≈ 4 min` — still one row

### Scenario: Finishing converts the row
- **Given** Ana's eager DES row exists and she completes at 10:08 (timer start 10:01)
- **When** the outcome is submitted
- **Then** the row shows `result: completed`, `startedAt ≈ 10:01`, `elapsedMs ≈ 7 min` and ranks normally; no DES row for Ana remains

### Scenario: Never-timed walk-away
- **Given** "Cid" registers and never presses Continuar
- **When** his run is closed as desisted
- **Then** the row keeps `startedAt` = registration with elapsed to lastSeen

### Scenario: DES never in ranking
- **Given** eager DES rows exist for live participants
- **When** the ranking is rendered
- **Then** only `completed`/`abandoned` rows appear
