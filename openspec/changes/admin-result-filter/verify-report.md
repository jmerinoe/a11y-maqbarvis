# Verify Report: Filter records by result + reorganize the records section

Date: 2026-11-30

## Automated verification

| Workspace | Command | Result |
|-----------|---------|--------|
| apps/experience | `npm test` | 25 files, 253 tests — pass |
| apps/kiosk | `npm test` | 2 files, 34 tests — pass |
| api | `npm test` | 2 files, 12 tests — pass |
| root | `npm run build` | vite build green for both apps |

## Requirement coverage

| REQ | Covered by | Status |
|-----|-----------|--------|
| REQ-980-01 Result select | `#filter-result`: Todos/Éxito/DNF/DES; test: option values | ✅ |
| REQ-980-02 Combined filtering | `shown` ANDs exp+result, `?? 'completed'` default; test: 4→2→1 rows | ✅ |
| REQ-980-03 Filter bar layout | `.admin-filters` toolbar with visible labels; `h2` = `Registros (N)` | ✅ |
| REQ-980-04 Persistence & actions | module filters + `selected` restore; `bindAdmin` keeps full `results` | ✅ |

## Manual verification (suggested)

1. http://localhost:5174/kiosko/#/admin (PIN `1234`) — Registros now shows the labeled filter bar.
2. Select `DES` in Resultado → only desisted rows; combine with Experiencia → intersection; count updates.
3. `Todas`/`Todos` restores the full list; filters survive an add/delete.
