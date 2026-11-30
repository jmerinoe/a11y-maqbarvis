# Apply Progress: Filter records by experience in the kiosk admin

Applied 2026-11-30. Single milestone per module; all tasks completed.

## M1 — Filter (kiosk admin)

- T1.1 `admin.js` — `recordsFilter` module-level state (`''` = todas) and `#filter-exp` select rendered in the records-section `h2`: "Todas" + one option per `EXPERIENCE_IDS`, with sr-only label and the active option preselected.
- T1.2 `admin.js` — `shown = recordsFilter ? results.filter(...) : results` feeds the row markup, the `Registros (N)` count, and `showRoute`; `bindAdmin(app, results)` still receives the full array so pk/rk lookup keeps working.
- T1.3 `admin.js` — `change` listener on `#filter-exp` sets `recordsFilter` and re-renders; the select's `selected` option restores the active filter on each render.

## M2 — Verification & docs

- T2.1 `kiosk.test.js` — three tests: select renders with `['', ...EXPERIENCE_IDS]` and "Todas" default; filtering to `chromatic` leaves one row and updates the count; the filter stays applied after a delete-triggered re-render (post-openAdmin fetches re-mocked — every `renderAdmin` refetches `adminResults`, and `window.confirm` stubbed for jsdom).
- T2.2 `npm test` + `npm run build` — green across the three workspaces.
- T2.3 This file + `verify-report.md`.
