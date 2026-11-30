# Verify Report: Filter records by experience in the kiosk admin

Date: 2026-11-30

## Automated verification

| Workspace | Command | Result |
|-----------|---------|--------|
| apps/experience | `npm test` | 25 files, 253 tests — pass |
| apps/kiosk | `npm test` | 2 files, 32 tests — pass |
| api | `npm test` | 2 files, 12 tests — pass |
| root | `npm run build` | vite build green for both apps |

## Requirement coverage

| REQ | Covered by | Status |
|-----|-----------|--------|
| REQ-970-01 Filter select | `#filter-exp` with "Todas" + `EXPERIENCE_IDS`, sr-only label; test: options + default | ✅ |
| REQ-970-02 Filtered display | `shown` feeds rows + `Registros (N)`; test: 3→1 rows + count | ✅ |
| REQ-970-03 Persistence in view | module-level `recordsFilter` + `selected` option; test: survives delete re-render | ✅ |
| REQ-970-04 Unaffected actions | `bindAdmin` resolves pk/rk on the full `results`; test: delete on filtered row works | ✅ |

## Manual verification (suggested)

1. http://localhost:5174/kiosko/#/admin (PIN `1234`) — Registros shows the new select next to Actualizar.
2. Choose `chromatic` → only chromatic rows; count updates; Ruta column still shows (chromatic has route data).
3. Choose `screen-reader` → Ruta column disappears (no route data in shown rows); `Todas` restores everything.
