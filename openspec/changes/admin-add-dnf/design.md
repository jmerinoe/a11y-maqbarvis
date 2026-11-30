# Design: Add DNF records from the kiosk admin

## Current state

- `admin.js` add form (`#add-form`): `add-user` (text), `add-exp` (select over `EXPERIENCE_IDS`), `add-route` (number, chromatic-only), `add-time` (MM:SS, required). Submit posts `{ user, experienceId, startedAt: endedAt, endedAt, elapsedMs, routeMinutes }` via `api.adminAdd` — **`result` is never sent**.
- `POST /api/ops/results` (real API, `api/src/functions/admin.js`): `result: body.result || 'completed'` — already honors an explicit `result`.
- Dev API (`apps/kiosk/vite.config.js`): `addResult` uses `body.result || 'completed'` — same passthrough.
- Rendering: admin rows show a `DNF` chip for `result === 'abandoned'`; the ranking sorts `abandoned` after `completed`, longest survival first — all already in place.

## Changes by file

### `apps/kiosk/src/admin.js`

- Form markup: insert a result select after `add-exp`:

```html
<label class="sr-only" for="add-result">Resultado (vacío para completado)</label>
<select id="add-result">
  <option value="">—</option>
  <option value="abandoned">DNF</option>
</select>
```

- Submit handler: `const result = document.getElementById('add-result').value;` then include `result: result || undefined` in the `adminAdd` payload — `undefined` fields are dropped by `JSON.stringify`, so only an explicit DNF reaches the API (keeps the contract identical for the default path).
- Reset: the form re-renders wholesale after each add (`renderAdmin`), so the select returns to "—" naturally.

### Tests — `apps/kiosk/src/tests/kiosk.test.js`

- The add form exposes `#add-result` with options `""` and `"abandoned"`.
- Submit with DNF selected calls `adminAdd` with `result: 'abandoned'`.
- Submit with the default option sends no `result` property.

## Accessibility

Same pattern as the other form controls: `sr-only` `<label>`, native `<select>` (keyboard/AT friendly). No i18n keys — "DNF" is a fixed badge abbreviation, consistent with the chips.

## Edge cases

| Case | Result |
|------|--------|
| Default "—" selected | No `result` in payload → API stores `completed` (unchanged behavior) |
| DNF selected | `result: 'abandoned'` → row shows DNF chip, ranks in the DNF block by elapsed desc |
| DNF + chromatic route | Both fields travel together; `routeMinutes` applies as usual |
| API offline | `adminAdd` fails → error notice, nothing stored (unchanged) |
