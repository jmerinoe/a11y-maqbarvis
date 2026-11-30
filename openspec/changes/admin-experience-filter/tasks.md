# Tasks: Filter records by experience in the kiosk admin

## M1 — Filter (kiosk admin)

- [x] T1.1 `admin.js`: `recordsFilter` module state + `#filter-exp` select (Todas + `EXPERIENCE_IDS`) in the records section
- [x] T1.2 `admin.js`: filtered rows + `Registros (N)` count + `showRoute` computed on shown rows; `bindAdmin` keeps full `results`
- [x] T1.3 `admin.js`: change listener re-renders with the filter preserved

## M2 — Verification & docs

- [x] T2.1 `kiosk.test.js`: select renders, filtering narrows rows + count, filter survives re-render
- [x] T2.2 `npm test` + `npm run build` green across workspaces
- [x] T2.3 `apply-progress.md` + `verify-report.md`
