# Apply Progress: Filter records by result + reorganize the records section

Applied 2026-11-30. Single milestone per module; all tasks completed.

## M1 — Result filter & filter bar (kiosk admin)

- T1.1 `admin.js` — `resultFilter` module state (`''` = todos; `completed`/`abandoned`/`desisted`) next to `recordsFilter`; `shown` pipelines both filters (`r.result ?? 'completed'` treats result-less records as completed, matching the API default).
- T1.2 `admin.js` — controls moved out of the `h2` into a `.admin-filters` toolbar above the table: `Experiencia`/`Resultado` labels wrapping their selects + the `Actualizar` button; the `h2` reverted to plain `Registros (N)`. Result options: Todos / Éxito / DNF / DES with `selected` state preserved on re-render.
- T1.3 `admin.js` — `#filter-result` change listener mirroring `#filter-exp`; both module filters survive re-renders.
- T1.4 `styles.css` — `.admin-filters` flex toolbar (muted labels `#93a5c7`, selects styled like `.admin-form` controls).

## M2 — Verification & docs

- T2.1 `kiosk.test.js` — tests: result select options `['', 'completed', 'abandoned', 'desisted']`; DES filter leaves 2 rows; +chromatic narrows to Belén's DES row with both selects still applied. Tests reset the module filters up front and clean them afterwards — `recordsFilter`/`resultFilter` persist across the whole test file.
- T2.2 `npm test` + `npm run build` — green across the three workspaces.
- T2.3 This file + `verify-report.md`.
