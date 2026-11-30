# Proposal: Sortable records table in the kiosk admin

## Problem

The admin records table renders rows in whatever order the API returns
(insertion order, oldest first). With the eager DES lifecycle the table fills
up quickly and the most relevant rows — the latest activity — sink to the
bottom. There is no way to reorder the listing.

## Change

Add column sorting to the records table:

- **Default order**: `Fin` (endedAt) **descending** — most recent records on
  top, which matches how the admin is used during the event.
- **Sortable columns**: Participante, Experiencia, Ruta (when shown), Tiempo,
  Fin — every data column except `Acciones`.
- **Header controls**: each sortable `<th>` contains a button; clicking it
  sorts ascending (per-column sensible default), clicking again toggles
  direction. The active column shows a direction arrow and `aria-sort`.
- Sort state is module-level and survives re-renders (add/edit/delete/
  refresh), like the existing filters; it resets on page reload.
- Sorting composes with the experience/result filters: filter → sort → render.

## Out of scope

- Server-side sorting or query params (the table already holds all rows).
- Multi-column sort, persisted sort across page reloads.

## Impact

`apps/kiosk/src/admin.js` (sort state + comparator + header markup),
`apps/kiosk/src/styles.css` (sort button/arrow styles), `kiosk.test.js`.
No API changes.
