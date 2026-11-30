# Verify Report: Blind Buy black overlay + admin toggle + new instructions

Date: 2026-11-30

## Automated verification

| Workspace | Command | Result |
|-----------|---------|--------|
| apps/experience | `npm test` | 26 files, 258 tests — pass |
| apps/kiosk | `npm test` | 2 files, 40 tests — pass |
| api | `npm test` | 3 files, 19 tests — pass |
| root | `npm run build` | vite build green for both apps |

## Requirement coverage

| REQ | Covered by | Status |
|-----|-----------|--------|
| REQ-1030-01 Overlay during the run | `mountExperienceTimer` → `mountBlindOverlay` when `session.blindOverlay`; `stopExperienceTimer` removes it; z 9000 < HUD 9999 < dialogs 10000; tests: mount/flag-gating/teardown | ✅ |
| REQ-1030-02 Admin toggle | `renderAdmin` fetches `/api/config`, `role="switch"` button POSTs flipped flag; tests: state render + POST | ✅ |
| REQ-1030-03 Config endpoints | `GET /api/config` default `true`; `POST /api/ops/config` PIN + boolean validation; dev API mirrors; `config.test.js` | ✅ |
| REQ-1030-04 New instructions | `objective`/`objectiveBlind`/`missionOutro`/`missionOutroBlind` in es+en; `field()` variant pick; tests assert NVDA link, black paragraph, "escuches", "¡Que empiece el reto!", no solo/a | ✅ |
| REQ-1030-05 Scope | Flag only set for `screen-reader`; other experiences untouched; test: chromatic session → no overlay | ✅ |

## Design notes confirmed

- The flag is fixed at registration — an admin flip applies to the next
  participant (mid-run toggling is out of scope).
- The overlay is a visual mask only — the DOM stays fully accessible to
  screen readers, and pointer events land on the layer (sighted clicks on
  hidden content are implicitly blocked).
- Offline/unreachable API → `blindOverlay` resolves `true` (fail-closed to
  the intended event mode).

## Manual verification (suggested)

1. http://localhost:5173/ → register in "Experiencia con lectores de pantalla"
   → instructions show the NVDA link + the black-screen paragraph +
   "¡Que empiece el reto!".
2. Continuar → whole page black except the timer and "Me rindo" (top right).
   NVDA still navigates; Tab keeps working.
3. Finish or abandon → congrats/abandon dialog visible, overlay gone.
4. http://localhost:5174/kiosko/#/admin (PIN `1234`) → "Modo ciego (BLIND BUY)"
   shows Activado; click → Desactivado; next registration runs sighted with
   the competition + cascos instructions.
