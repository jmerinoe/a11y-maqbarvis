# Tasks: Add DNF records from the kiosk admin

## M1 — Add form (kiosk)

- [x] T1.1 `admin.js`: `#add-result` select ("—" default / `DNF` → `abandoned`) in the add form
- [x] T1.2 `admin.js`: submit includes `result: 'abandoned'` only when DNF is picked

## M2 — Verification & docs

- [x] T2.1 `kiosk.test.js`: select renders, DNF submit sends `result: 'abandoned'`, default sends none
- [x] T2.2 `npm test` + `npm run build` green across workspaces
- [x] T2.3 `apply-progress.md` + `verify-report.md`
