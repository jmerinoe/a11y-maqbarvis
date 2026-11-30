# Proposal: Filter records by result + reorganize the records section

## Why

The admin records table can now be filtered by experience, but the three outcome types — Éxito (`completed`), DNF (`abandoned`) and DES (`desisted`) — still share one list. With DES records accumulating, auditing a single outcome type (e.g., "who desisted?") means scanning everything.

The records section SHALL gain a second filter for the result value — and the growing cluster of controls (two selects + the Actualizar button) SHALL move out of the `h2` into a dedicated filter bar so the section stays readable.

## What Changes

### Scope

1. **Result filter** — select with "Todos" (default), "Éxito" (`completed`), "DNF" (`abandoned`), "DES" (`desisted`). Combines with the experience filter (logical AND) on the already-loaded results.
2. **Filter bar** — a `.admin-filters` row above the table holds both selects with visible labels ("Experiencia", "Resultado") and the `Actualizar` button; the `h2` goes back to just `Registros (N)`.
3. **Module state** — `recordsFilter` (experience) + `resultFilter` (`''` = all); both survive re-renders like the current experience filter.

### Out of scope

- Filtering the API query (still client-side).
- Sorting/grouping changes, multi-select, or date filters.

## How

- `admin.js`: `shown = results.filter(exp).filter(result)` feeds rows, count, `showRoute`.
- Markup: `h2` → `Registros (N)`; new `.admin-filters` div: `<label>Experiencia <select>` + `<label>Resultado <select>` + refresh button.
- `styles.css`: `.admin-filters` — flex row, small gap, muted labels matching existing admin styles.

### Testing strategy

- Kiosk tests: result select renders with the 4 options; combined filters intersect correctly (experience AND result); count updates; both filters survive a re-render.

### Delivery

Single commit. `admin.js` + `styles.css` + tests + openspec docs.

## Assumptions

- Visible labels instead of sr-only — the user asked for an orderly layout; labeled controls are clearer for admins (and still accessible).
- "Éxito" labels `completed`, "DNF" labels `abandoned`, "DES" labels `desisted` — consistent with the chips.
