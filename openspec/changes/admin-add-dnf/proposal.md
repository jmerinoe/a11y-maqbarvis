# Proposal: Add DNF records from the kiosk admin

## Why

The kiosk admin "Añadir registro" form always creates `completed` records — the `result` field is never sent, so the API defaults it. When an organizer needs to register a manual DNF (e.g., a participant who gave up away from the kiosk, or a record entered after the fact), there is no way to do it without touching the API directly.

The form SHALL gain a result selector with two options: empty (default, `completed`) and **DNF** (`abandoned`), so manual records can be created with the same outcome values the app produces.

## What Changes

### Scope

1. **Add form** (`apps/kiosk/src/admin.js`) — a `<select>` next to participant/experience with two choices: empty ("—", default → `completed`) and `DNF` (→ `abandoned`). On submit, `result: 'abandoned'` is included in the `adminAdd` payload when DNF is selected; otherwise nothing is sent (the API defaults to `completed`).
2. **No API changes** — `POST /api/ops/results` already accepts `result` (`body.result || 'completed'`), and the dev API in `vite.config.js` passes it through too.
3. **No edit-form changes** — the selector is only in the add form; editing `result` on existing rows stays out of scope.

### Out of scope

- Offering `desisted` (DES) in the selector — DES records are produced by the experience app lifecycle, not entered manually.
- Changing how DNF rows rank or display — the existing DNF chip and ranking order already handle `abandoned` rows.

## How

- `admin.js` render: `<select id="add-result">` with options `""` (label "—") and `"abandoned"` (label "DNF"), an `sr-only` label like the other fields.
- `admin.js` submit: read the select; when `abandoned` is picked add `result: 'abandoned'` to the `adminAdd` body. After a successful add the select resets with the rest of the form.

### Testing strategy

- Kiosk tests: the form renders the result select with the DNF option; submitting with DNF sends `result: 'abandoned'`; submitting without it sends no `result` field.

### Delivery

Single commit. 1 source file + test + openspec docs.

## Assumptions

- `abandoned` is the internal value; the visible label is `DNF` (consistent with the existing chip).
- The add form keeps `startedAt = endedAt` (instant record) — unchanged behavior; DNF elapsed time comes from the MM:SS field as usual.

## Risks

| Risk | Mitigation |
|------|------------|
| Confusing option meaning ("nada") | Empty option labelled "—" (default) keeps current behavior; only explicit DNF marks abandoned |
