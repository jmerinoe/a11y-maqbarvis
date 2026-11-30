# Proposal: Filter records by experience in the kiosk admin

## Why

The kiosk admin records table lists **every** result across all experiences in a single `elapsedMs`-sorted list. As the log grows — especially now that DES and manual DNF records accumulate — finding or auditing the records of one experience requires scanning the whole table.

The "Registros" section SHALL gain an experience filter: a select with "Todas" plus one option per experience, narrowing the displayed rows without touching the stored data.

## What Changes

### Scope

1. **Filter select** (`apps/kiosk/src/admin.js`) — in the records section header (next to the `Actualizar` button): "Todas" + the fixed `EXPERIENCE_IDS` list. Client-side filtering of the already-fetched `results` array — no extra requests.
2. **Filtered rendering** — the table rows and the `Registros (N)` count reflect the active filter; the filter selection survives re-renders (add/edit/delete refresh the same view) via a module-level value.
3. **Row actions unaffected** — edit/delete keep working on the filtered rows; the route column still appears when any *displayed* record has route data.

### Out of scope

- Server-side filtering (`?experienceId=` on `ops/results` exists but isn't needed — the dataset is small and already loaded).
- Filtering the add form's experience select, reset buttons, or presentation board.
- Multi-select or text search.

## How

- Module state: `let recordsFilter = ''` — `''` means all.
- `renderAdmin`: read `recordsFilter`, render the select with it selected, compute `shown = recordsFilter ? results.filter(...) : results`; rows + count use `shown`. `bindAdmin` still receives the full `results` (row lookup by pk/rk already resolves against the full list).
- `bindAdmin`: `change` listener on `#filter-exp` → set `recordsFilter` → `renderAdmin(app)`.

### Testing strategy

- Kiosk tests: select renders with "Todas" + experience options; selecting an experience shows only its rows and updates the count; filter persists across an add/delete re-render.

### Delivery

Single commit. 1 source file + tests + openspec docs.

## Assumptions

- Fixed `EXPERIENCE_IDS` options (same list as the add form) rather than only experiences present in the data — predictable UI even when a filter would yield zero rows.
- Filter state lives only in the module (resets on page reload / leaving admin — acceptable for an admin tool).

## Risks

| Risk | Mitigation |
|------|------------|
| User thinks records were deleted when filtered | "Todas" is the default on each page load; the count `Registros (N)` shows the filtered number |
