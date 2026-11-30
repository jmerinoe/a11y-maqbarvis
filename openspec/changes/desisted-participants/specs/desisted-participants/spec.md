# Spec: Record every participant — DES entries for unfinished runs

## Purpose

The kiosk admin records table SHALL list every participant who started a timed run, including those who never reached an outcome. Runs that end without `completed` or `abandoned` — tab closed, session dropped, run superseded — SHALL be recorded as `result: 'desisted'` and displayed with a `DES` badge, an elapsed time, and an end timestamp. `desisted` records SHALL NOT appear in the app ranking or the kiosk board.

## Requirements

### REQ-930-01: Open-run registry
While a registered session is alive (run timed or not yet timed), the app SHALL maintain an entry `{ id, user, experienceId, registeredAt, startedAt, lastSeen }` in `localStorage['faro-open-runs']`, created at login (`registeredAt` doubles as the entry id), given `startedAt` when the timer starts, and refreshed (`lastSeen`) at least every 15 seconds while the tab is open.

### REQ-930-02: Registry cleanup on outcome
When a `completed` or `abandoned` result is submitted for a run, its open-run entry SHALL be removed so no `desisted` record can follow for the same run.

### REQ-930-03: DES on session drop
Any session drop (`clearSession`) for a session with a registered user and a live registry entry but no recorded outcome SHALL first submit a `desisted` result, with `endedAt` taken from the registry `lastSeen` (fallback: detection time). Sessions with a recorded outcome (`completedAt` or `abandoned`) and sessions without a registered user SHALL emit nothing.

### REQ-930-04: Sweep on registration
When a new participant registers, every other open run in the registry SHALL be closed as `desisted` — one record per stale entry. The registering session's own entry SHALL NOT be swept.

### REQ-930-05: DES record shape
A `desisted` record SHALL carry `user`, `experienceId`, `startedAt` (timer start, or registration time when the timer never started), `endedAt`, `elapsedMs` (≥ 1 ms), `result: 'desisted'`, and no mission metrics (`routeMinutes`, `appointmentAt`). It SHALL go through `submitResult`, inheriting local persistence and the offline pending queue.

### REQ-930-06: API contract
`POST /api/results` SHALL accept `result: 'desisted'` in addition to `'completed'` and `'abandoned'`, defaulting to `'completed'` when absent; other values SHALL still be rejected with 400. `GET /api/ranking` SHALL continue returning only `completed`/`abandoned` rows and SHALL NOT include `result: 'desisted'` records.

### REQ-930-07: Kiosk admin display
The kiosk admin records table SHALL render a `DES` badge next to the participant name for `result === 'desisted'` rows, alongside the existing time and end-date/time columns. The badge SHALL NOT rely on color alone (visible text `DES`).

### REQ-930-08: Ranking exclusion
`desisted` records SHALL NOT appear in `#/ranking` (app) nor on the kiosk presentation board, in either API or local-fallback mode.

## Scenarios

### Scenario: Participant closes the tab mid-run
- **Given** participant "Ana" started a chromatic run at 10:00 and closed the browser at ~10:04
- **When** participant "Belén" registers at 10:10
- **Then** the registry sweep submits `{ user: 'Ana', result: 'desisted', elapsedMs ≈ 4 min, endedAt ≈ 10:04 }` and the admin table shows Ana with a `DES` chip

### Scenario: Registered participant walks away on instructions
- **Given** "Ana" registered at 10:00 and closed the tab at ~10:02 without pressing "Continuar"
- **When** the next registration sweeps the registry
- **Then** a `desisted` record lands with `startedAt ≈ 10:00` (registration), `endedAt ≈ 10:02` (last seen)

### Scenario: Participant returns to the picker mid-run
- **Given** a session with a registered user and no outcome
- **When** the hash changes to `#/experiences`
- **Then** a `desisted` result is submitted before `clearSession()` completes and no timer remains

### Scenario: Completed run is not double-recorded
- **Given** a run that submitted `result: 'completed'`
- **When** the next participant starts a run
- **Then** no `desisted` record exists for the completed run

### Scenario: DES invisible to rankings
- **Given** results containing `completed`, `abandoned`, and `desisted` rows
- **When** `GET /api/ranking` or `getRanking` runs
- **Then** only `completed`/`abandoned` rows are returned, in the existing order

### Scenario: Admin sees the DES row
- **Given** a `desisted` record in the results table
- **When** an admin opens the kiosk admin records list
- **Then** the row shows the participant, experience, elapsed time, end timestamp, and a `DES` badge

### Scenario: API rejects unknown result values
- **Given** a `POST /api/results` payload with `result: 'cheated'`
- **When** the API validates it
- **Then** it responds 400 and stores nothing
