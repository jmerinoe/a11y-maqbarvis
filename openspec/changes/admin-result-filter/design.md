# Design: Filter records by result + reorganize the records section

## Current state

- `renderAdmin` computes `shown = recordsFilter ? results.filter(exp) : results`; rows, `Registros (N)` count and `showRoute` derive from `shown`.
- The `#filter-exp` select and `#admin-refresh` button live inside the records `h2` — workable for one control, cluttered for three.
- `bindAdmin` wires `#filter-exp` change → set `recordsFilter` → `renderAdmin(app)`.

## Changes by file

### `apps/kiosk/src/admin.js`

- State: add `let resultFilter = '';` beside `recordsFilter` — `''` = todos; values `completed`/`abandoned`/`desisted`.
- Filter pipeline:

```js
const shown = results
  .filter((r) => !recordsFilter || r.experienceId === recordsFilter)
  .filter((r) => !resultFilter || (r.result ?? 'completed') === resultFilter);
```

- Markup — `h2` simplifies to `Registros (N)`; a filter bar carries the controls:

```html
<h2>Registros (${shown.length})</h2>
<div class="admin-filters">
  <label>Experiencia
    <select id="filter-exp">
      <option value="">Todas</option>
      ${EXPERIENCE_IDS.map(...) /* selected attr preserved */}
    </select>
  </label>
  <label>Resultado
    <select id="filter-result">
      <option value="">Todos</option>
      <option value="completed"${resultFilter === 'completed' ? ' selected' : ''}>Éxito</option>
      <option value="abandoned"${resultFilter === 'abandoned' ? ' selected' : ''}>DNF</option>
      <option value="desisted"${resultFilter === 'desisted' ? ' selected' : ''}>DES</option>
    </select>
  </label>
  <button id="admin-refresh" class="admin-refresh" type="button">Actualizar</button>
</div>
```

- `bindAdmin`: same change-handler pattern for `#filter-result` → `resultFilter` → `renderAdmin(app)`.

### `apps/kiosk/src/styles.css`

- `.admin-filters`: `display: flex; gap: .75rem; align-items: center; margin: 0 0 .75rem;` labels get the muted admin tone; keep it compact so it reads as a toolbar, not a form.

### Tests — `apps/kiosk/src/tests/kiosk.test.js`

- Result select renders with `['', 'completed', 'abandoned', 'desisted']`.
- Combined: `chromatic` + `desisted` shows only matching rows and the filtered count.
- Both selections persist across a re-render.

## Accessibility

Visible `<label>` wrapping each select (label wraps input → associated implicitly, standard pattern). Option texts in Spanish matching the chips (Éxito/DNF/DES). The `h2` reverts to a plain heading — cleaner for AT navigation.

## Edge cases

| Case | Result |
|------|--------|
| Experience + result with no matches | `Sin registros` + `Registros (0)` |
| Record without `result` field | Treated as `completed` (`?? 'completed'`) — same default as the API |
| Leave admin and return | Both module filters persist for the session; reload resets both |
