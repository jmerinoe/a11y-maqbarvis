# Verify Report: Sortable records table in the kiosk admin

Date: 2026-11-30

## Automated verification

| Workspace | Command | Result |
|-----------|---------|--------|
| apps/experience | `npm test` | 25 files, 254 tests — pass |
| apps/kiosk | `npm test` | 2 files, 38 tests — pass |
| api | `npm test` | 2 files, 14 tests — pass |
| root | `npm run build` | vite build green for both apps |

## Requirement coverage

| REQ | Covered by | Status |
|-----|-----------|--------|
| REQ-1020-01 Default order Fin desc | `recordsSort` default `{ endedAt, desc }`; test: newest first + `aria-sort` on Fin | ✅ |
| REQ-1020-02 Per-column sort controls | `sortTh` buttons on every data column; first click = column default, repeat = toggle; Acciones unsorted | ✅ |
| REQ-1020-03 Indicator & a11y | `aria-sort` on active column only; `▲`/`▼` active / `↕` inactive, `aria-hidden` | ✅ |
| REQ-1020-04 Composition & persistence | filter → sort pipeline; module state survives add/edit/delete/refresh re-renders | ✅ |
| REQ-1020-05 Missing values | `sortRecords` null/NaN guard → always last; test: Ruta asc + desc | ✅ |

## Manual verification (suggested)

1. http://localhost:5174/kiosko/#/admin (PIN `1234`) — records render newest `Fin` first; the Fin header shows the active arrow.
2. Click `Tiempo` → shortest first; click again → longest first; arrow + `aria-sort` flip.
3. Click `Participante` → alphabetical; combine with a result filter → sorted subset only.
4. Rows without `Ruta` stay at the bottom under both Ruta directions.
