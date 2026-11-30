# Tasks: Blind Buy black overlay + admin toggle + new instructions

## M1 — API & dev API

- [x] T1.1 `api/src/lib/table.js`: `settings` table client + `getSetting`/`setSetting`
- [x] T1.2 `api/src/functions/public.js`: `GET /api/config` → `{ blindOverlay }` (default true)
- [x] T1.3 `api/src/functions/admin.js`: `POST /api/ops/config` (PIN) → persist `blindOverlay`
- [x] T1.4 `apps/kiosk/vite.config.js`: in-memory `blindOverlay` + both endpoints

## M2 — Experience: overlay + flag + instructions

- [x] T2.1 `components/blind-overlay.js`: mount/unmount; `styles/main.css`: `#blind-overlay` z 9000 black layer
- [x] T2.2 `components/experience-timer.js`: mount overlay when `session.blindOverlay`, unmount in `stopExperienceTimer`
- [x] T2.3 `api/client.js` + `screens/login.js`: `apiGetConfig` → `session.blindOverlay` at registration (screen-reader only)
- [x] T2.4 `data/experiences.js`: new objective (+NVDA link), `objectiveBlind`, updated `missionOutro`, new `missionOutroBlind` (es + en)
- [x] T2.5 `screens/instructions.js`: `*Blind` variant selection

## M3 — Kiosk admin toggle

- [x] T3.1 `api.js`: `config` + `adminSetConfig`
- [x] T3.2 `admin.js`: "Modo ciego (BLIND BUY)" section + toggle + notice
- [x] T3.3 `styles.css`: `.admin-toggle` styles

## M4 — Verification & docs

- [x] T4.1 Experience tests (`blind-overlay.test.js`): overlay mounts with the HUD only when flagged (screen-reader), HUD stays usable, unmounts on stop; instructions pick blind variants (NVDA link, no solo/a, "escuches", "¡Que empiece el reto!"). `user-experience-timer.test.js` assertions updated to the new copy.
- [x] T4.2 API tests (`config.test.js`): config default true, POST persists, PIN + boolean validation; kiosk tests: toggle renders state + POSTs the flipped flag; `kiosk-a11y.test.js` mock extended (`config`/`adminSetConfig`)
- [x] T4.3 `npm test` + `npm run build` green (258 + 40 + 19 tests)
- [x] T4.4 `apply-progress.md` + `verify-report.md`
