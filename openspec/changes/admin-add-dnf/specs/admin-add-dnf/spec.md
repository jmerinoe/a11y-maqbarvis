# Spec: Add DNF records from the kiosk admin

## Purpose

The kiosk admin "Añadir registro" form SHALL allow creating records with `result: 'abandoned'` (DNF) in addition to the default `completed`, via a result selector offering only "—" (empty, default) and "DNF".

## Requirements

### REQ-960-01: Result selector in the add form
The add form SHALL contain a select with exactly two options: an empty/default option (label "—") and a DNF option whose underlying value is `abandoned`. The select SHALL have an accessible label (sr-only, matching the other fields' pattern).

### REQ-960-02: Submit behavior
When DNF is selected, the submit SHALL include `result: 'abandoned'` in the `adminAdd` payload. When the default option is selected, the payload SHALL NOT include a `result` property (the API defaults to `completed`). All other fields (participant, experience, time, optional route) SHALL behave as before.

### REQ-960-03: Created DNF records
A record added with DNF SHALL appear in the admin records table with the `DNF` badge and SHALL rank in the existing DNF block (after completed, longest survival first) — no new display or ordering logic.

## Scenarios

### Scenario: Adding a DNF record
- **Given** the admin opens the kiosk admin and enters participant "Ana", experience "chromatic", time "02:30", selects "DNF"
- **When** the form is submitted
- **Then** `POST /api/ops/results` receives `result: 'abandoned'` and the records table shows Ana with a `DNF` chip

### Scenario: Adding a default record stays unchanged
- **Given** the result select is left on "—"
- **When** the form is submitted
- **Then** the payload carries no `result` field and the record is stored as `completed`
