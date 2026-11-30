# Apply Progress: Blind Buy black overlay + admin toggle + new instructions

Applied 2026-11-30. Four milestones; all tasks completed.

## M1 — API & dev API

- T1.1 `table.js` — third table `settings` in `getTableClients`/`ensureTables`;
  `getSetting`/`setSetting` read/upsert scalar flags under pk `global`.
- T1.2 `public.js` — `GET /api/config` → `{ blindOverlay }`; missing row ⇒ `true`.
- T1.3 `admin.js` — `POST /api/ops/config` (PIN): validates `blindOverlay` is a
  boolean, upserts, returns `{ ok, blindOverlay }`.
- T1.4 `vite.config.js` dev API — in-memory `blindOverlay` (default `true`) +
  `GET /api/config` + PIN-guarded `POST /api/ops/config`.

## M2 — Experience: overlay + flag + instructions

- T2.1 `blind-overlay.js` — `mountBlindOverlay`/`unmountBlindOverlay` append/remove
  `#blind-overlay` (`aria-hidden`) on `document.body`; `main.css` gives it
  `position: fixed; inset: 0; background: #000; z-index: 9000` — below the HUD
  (9999) and dialogs (10000).
- T2.2 `experience-timer.js` — `mountExperienceTimer` mounts the overlay when
  `getSession()?.blindOverlay`; `stopExperienceTimer` always unmounts it (every
  exit path already calls it).
- T2.3 `api/client.js` `apiGetConfig` (fail-closed default `true`) +
  `login.js` stores `blindOverlay: exp === 'screen-reader' && cfg.blindOverlay`
  on the session at registration.
- T2.4 `experiences.js` — `objective` rewritten (NVDA + "aquí" link, es/en);
  `objectiveBlind` appends the black-screen paragraph; `missionOutro` drops
  "¡No estarás solo/a!…" and reads "escuches"; `missionOutroBlind` drops the
  competition + cascos/antifaz lines and closes with "¡Que empiece el reto!".
- T2.5 `instructions.js` — `field(name)` resolves `experience[name + 'Blind']`
  when `session.blindOverlay`, falling back to the base field.

## M3 — Kiosk admin toggle

- T3.1 `api.js` — `api.config` (public GET) + `api.adminSetConfig` (PIN POST).
- T3.2 `admin.js` — `renderAdmin` fetches `/api/config` alongside results and
  renders a `role="switch"` toggle under "Modo ciego (BLIND BUY)"; clicking
  POSTs the flipped flag and re-renders with a notice.
- T3.3 `styles.css` — `.admin-toggle` pill with state dot (cyan when on).

## M4 — Verification & docs

- T4.1 `blind-overlay.test.js` (4 tests): overlay mounts only with the flag on
  a screen-reader session, HUD stays present, unmounts with the timer;
  instructions swap to blind variants and keep base variants otherwise.
- T4.2 `config.test.js` (5 tests): GET default true, POST persists, 403/400
  guards. `kiosk.test.js` (+2): toggle renders state, click POSTs the flipped
  flag. `kiosk-a11y.test.js` and `kiosk.test.js` mocks extended with
  `config`/`adminSetConfig`; `user-experience-timer.test.js` assertions moved
  to the new copy.
- T4.3 `npm test` — 258 + 40 + 19 green; `npm run build` green.
- T4.4 This file + `verify-report.md`.
