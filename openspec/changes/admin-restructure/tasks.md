# Tasks: Restructure the ranking admin into three screens

## M1 — Screens & nav (kiosk admin)

- [x] T1.1 `admin.js`: `adminSection` module state + `.admin-nav` bar (General / Kiosko / Experiencias, `aria-current`) + per-screen section map
- [x] T1.2 `admin.js`: titles — `Administración A11y Experience Center` (page + PIN gate), `Experiencias > Blind Buy`, toggle renamed `Modo no visual`; "Vídeo" heading renamed `Visualización`
- [x] T1.3 `admin.js`: guard every `getElementById`/`querySelector` binding in `bindAdmin` so absent sections don't throw
- [x] T1.4 `styles.css`: `.admin-nav` tab styles

## M2 — Verification & docs

- [x] T2.1 `kiosk.test.js` / `kiosk-a11y.test.js`: fix selectors that assumed one-page admin; nav switching tests (only active section rendered, state persists)
- [x] T2.2 `npm test` + `npm run build` green (258 + 42 + 19 tests)
- [x] T2.3 `apply-progress.md` + `verify-report.md`
