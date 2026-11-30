# Design: Sortable records table

## Sort state

Module-level, mirroring `recordsFilter`/`resultFilter`:

```js
let recordsSort = { key: 'endedAt', dir: 'desc' };
```

Survives the wholesale `renderAdmin` re-renders; resets on page load.

## Sortable columns

| Column | Key | Type | Default dir on first click |
|--------|-----|------|----------------------------|
| Participante | `user` | string (localeCompare) | asc |
| Experiencia | `experienceId` | string | asc |
| Ruta | `routeMinutes` | number | asc |
| Tiempo | `elapsedMs` | number | asc |
| Fin | `endedAt` | ISO string | desc |

`Acciones` is not sortable. `Ruta` is only rendered when `showRoute`; the sort
key still applies if selected while the column was visible — no special-casing.

## Comparator

- Strings: `localeCompare` (case-insensitive default).
- Numbers: `a - b`.
- `endedAt`: ISO-8601 strings compare chronologically; `Date.parse` for safety.
- **Missing values always last**, regardless of direction (`null`/`undefined`
  routeMinutes, empty endedAt).
- `Array.prototype.sort` is stable — rows that compare equal keep their
  current relative order.

Applied after the two filters:

```js
const shown = results
  .filter(recordsFilter)
  .filter(resultFilter)
  .sort(byKey(recordsSort));
```

## Header controls

Each sortable `<th>` wraps its label in a button:

```html
<th scope="col" aria-sort="descending">
  <button class="admin-sort" type="button" data-key="endedAt">
    Fin <span class="sort-arrow" aria-hidden="true">▼</span>
  </button>
</th>
```

- `aria-sort` (`ascending`/`descending`) on the **active** column only; other
  sortable headers keep the button but no `aria-sort`.
- Arrow glyph: `▲` asc / `▼` desc, `aria-hidden` (the state is announced by
  `aria-sort`). Non-active sortable headers show a muted `↕` affordance.
- Click behavior: same key → toggle `dir`; new key → column default dir.

`Acciones` stays a plain `<th>`.

## Why client-side

`GET /api/ops/results` already returns every row; sorting in memory is instant
and keeps edit/delete resolution unchanged (rows carry `data-pk`/`data-rk`).

## Edge cases

- Eager DES rows (`endedAt == registeredAt`) rise to the top under the default
  sort — exactly the live-activity view wanted during the event.
- `showRoute` toggling off while sorting by `routeMinutes`: the sort still
  applies (harmless — invisible column order on filtered rows).
