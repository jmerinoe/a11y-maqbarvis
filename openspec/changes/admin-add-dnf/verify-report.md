# Verify Report: Add DNF records from the kiosk admin

Date: 2026-11-30

## Automated verification

| Workspace | Command | Result |
|-----------|---------|--------|
| apps/experience | `npm test` | 25 files, 253 tests — pass |
| apps/kiosk | `npm test` | 2 files, 29 tests — pass |
| api | `npm test` | 2 files, 12 tests — pass |
| root | `npm run build` | vite build green for both apps |

## Requirement coverage

| REQ | Covered by | Status |
|-----|-----------|--------|
| REQ-960-01 Result selector | `admin.js` `#add-result` (`—` / `DNF`→`abandoned`, sr-only label); test: options + default | ✅ |
| REQ-960-02 Submit behavior | `admin.js` submit spread; tests: `result: 'abandoned'` on DNF, no `result` key by default | ✅ |
| REQ-960-03 Created DNF records | existing DNF chip + DNF ranking block — reused, no new logic | ✅ |

## Manual verification (suggested)

1. Open http://localhost:5174/kiosko/#/admin (dev PIN `1234`).
2. Añadir registro: participante, experiencia, tiempo, **DNF** en el desplegable → aparece con chip `DNF` en la tabla.
3. Check the kiosk board — the row ranks in the DNF block (after completed).
