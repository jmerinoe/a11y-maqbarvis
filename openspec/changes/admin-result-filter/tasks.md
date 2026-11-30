# Tasks: Filter records by result + reorganize the records section

## M1 — Result filter & filter bar (kiosk admin)

- [x] T1.1 `admin.js`: `resultFilter` state + combined exp/result `shown` pipeline
- [x] T1.2 `admin.js`: `.admin-filters` bar — labeled `Experiencia`/`Resultado` selects + Actualizar button; `h2` back to plain `Registros (N)`
- [x] T1.3 `admin.js`: `#filter-result` change listener; both filters preserved on re-render
- [x] T1.4 `styles.css`: `.admin-filters` toolbar layout

## M2 — Verification & docs

- [x] T2.1 `kiosk.test.js`: result select renders, combined filtering narrows rows + count, filters survive re-render
- [x] T2.2 `npm test` + `npm run build` green across workspaces
- [x] T2.3 `apply-progress.md` + `verify-report.md`
