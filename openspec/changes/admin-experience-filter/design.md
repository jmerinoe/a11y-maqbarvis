# Design: Filter records by experience in the kiosk admin

## Current state

- `renderAdmin(app)` fetches `api.adminResults()` → `results` array → renders `<section>` "Registros (N)" with one row per record (`data-pk`/`data-rk` on `<tr>`), sorted `elapsedMs` asc by the API.
- `showRoute` is derived from `results.some(r => r.routeMinutes != null)` and controls a table column.
- `bindAdmin(app, results)` wires row edit/delete (lookup by pk/rk in the full `results`), the add form, theme/video sections, resets.
- `EXPERIENCE_IDS = ['screen-reader', 'chromatic', 'comprehension']` is already the fixed experience list used by the add form.

## Changes by file

### `apps/kiosk/src/admin.js`

- Module state: `let recordsFilter = '';` — `''` = todas.
- `renderAdmin` — after fetching `results`:

```js
const shown = recordsFilter ? results.filter((r) => r.experienceId === recordsFilter) : results;
```

  `shown` feeds the row markup, `showRoute`, and the `Registros (N)` count; `bindAdmin(app, results)` keeps the **full** array (edit lookup must resolve any pk/rk).

- Section markup:

```html
<h2>Registros (${shown.length})
  <label class="sr-only" for="filter-exp">Filtrar por experiencia</label>
  <select id="filter-exp">
    <option value="">Todas</option>
    ${EXPERIENCE_IDS.map((id) => `<option value="${id}"${id === recordsFilter ? ' selected' : ''}>${id}</option>`).join('')}
  </select>
  <button id="admin-refresh" class="admin-refresh" type="button">Actualizar</button>
</h2>
```

- `bindAdmin`: `document.getElementById('filter-exp').addEventListener('change', (e) => { recordsFilter = e.target.value; renderAdmin(app); })`.

### Tests — `apps/kiosk/src/tests/kiosk.test.js`

- Filter select renders with `['', ...EXPERIENCE_IDS]` values, "Todas" default.
- Selecting `chromatic` shows only chromatic rows and updates `Registros (N)`.
- The selection survives a re-render (e.g., after deleting a row the filter still applies).

## Accessibility

Native `<select>` + sr-only `<label>` — same pattern as the add form. Filtered state is textually visible via the `Registros (N)` count and the select's own value.

## Edge cases

| Case | Result |
|------|--------|
| Filter to an experience with no records | Table shows `Sin registros`, count `Registros (0)` |
| Route column while filtered | `showRoute` computed on `shown` — column hides if no displayed row has route data |
| Edit/delete on a filtered row | Resolves against the full `results` array — unaffected |
| Admin leaves and returns | `recordsFilter` persists in-module for the session; a page reload resets to "Todas" |
