# Spec: Sortable records table in the kiosk admin

Change slug: `admin-records-sort`

## Requirements

### REQ-1020-01: Default order by end date descending

**When** the admin records table renders, **then** rows are sorted by `Fin`
(`endedAt`) descending — the most recent record appears first.

### REQ-1020-02: Per-column sorting controls

**When** the user activates a column header control (Participante,
Experiencia, Ruta, Tiempo or Fin), **then** the table sorts by that column:

- First click applies the column's default direction (ascending for text and
  numeric columns, descending for Fin).
- Clicking the already-active column toggles the direction.
- The `Acciones` column is not sortable.

### REQ-1020-03: Sort indicator and accessibility

**When** a column is the active sort, **then** its header carries
`aria-sort="ascending|descending"` and a direction arrow; other sortable
headers expose the button without `aria-sort`.

### REQ-1020-04: Composition and persistence

**When** filters and sorting are combined, **then** sorting applies to the
filtered set only. The sort state persists across in-page re-renders (add,
edit, delete, Actualizar) and resets on page reload.

### REQ-1020-05: Missing values

**When** a row lacks a value for the sorted column (no `routeMinutes`, empty
`endedAt`), **then** it always sorts last regardless of direction.

## Acceptance criteria

1. Fresh render → newest `endedAt` first.
2. Click `Tiempo` → ascending elapsed; click again → descending.
3. Click `Participante` → alphabetical; arrow + `aria-sort` reflect the state.
4. Filter by result + sort by `Fin` → sorted subset only.
5. Rows without `routeMinutes` sort last under either Ruta direction.
