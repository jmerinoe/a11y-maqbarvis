# Proposal: Blind Buy black overlay + admin toggle + new instructions

## Problem

The BLIND BUY (screen-reader) experience currently relies on a physical
blindfold to keep participants from seeing the screen. We want a software
solution: a black overlay that hides the whole page during the run, so the
experience can only be completed with a screen reader — plus an admin switch
to enable/disable it, and updated instructions that explain the black screen.

## Change

### 1. Black overlay (experience app)

- A per-run flag `session.blindOverlay` is resolved **at registration**:
  `experienceId === 'screen-reader'` AND the server setting `blindOverlay`.
- The overlay is a fixed full-screen black layer mounted when the participant
  presses **Continuar** (timer start) and removed when the run ends
  (congrats, abandon, mission exit) — it lives and dies with
  `#experience-hud` (`mountExperienceTimer`/`stopExperienceTimer`).
- Stacking: overlay `z-index: 9000` → below `#experience-hud` (9999, timer +
  "Me rindo" stay visible and operable) and below dialogs (10000, so the
  abandon/congrats dialogs still work and announce themselves).
- Only the screen-reader experience; other experiences unaffected.

### 2. Admin toggle (kiosk admin + API)

- API: new `settings` table; `GET /api/config` (public) → `{ blindOverlay }`;
  `POST /api/ops/config` (PIN-guarded) → `{ blindOverlay }` persists it.
- Kiosk admin: new section "Modo ciego (BLIND BUY)" with an on/off control
  showing the current state.
- Dev API (kiosk `vite.config.js`) mirrors both endpoints, in-memory.
- Default when unset/unreachable: **on** (the intended event mode).

### 3. Instructions (screen-reader experience)

- `objective` (base): new text + NVDA link ("aquí" →
  https://nvda.es/descargas/descarga-de-nvda/).
- `objectiveBlind` (only when overlay on): same + the "al pulsar Continuar la
  pantalla se mostrará en negro" paragraph.
- `missionOutro`: drop the "¡No estarás solo/a!…" paragraph (both modes);
  "aparezca" → "escuches".
- `missionOutroBlind` (overlay on): base outro without the competition and
  cascos/antifaz paragraphs; closing line "¡Que empiece el reto!".
- `instructions.js` picks the `*Blind` variant of each field when
  `session.blindOverlay` is set.

## Out of scope

- Live toggling mid-run (the flag is fixed at registration; an admin flip
  applies to the next participant).
- Blinding the login/instructions screens themselves (they must stay readable;
  the overlay starts at Continuar).
- Blocking keyboard/SR access — the overlay is a visual mask only; the DOM
  remains fully operable for assistive tech.

## Impact

`apps/experience`: `data/experiences.js`, `screens/instructions.js`,
`screens/login.js`, `components/experience-timer.js`, new
`components/blind-overlay.js`, `api/client.js`, `styles/main.css`, tests.
`api`: `lib/table.js` (settings), `functions/public.js` (GET config),
`functions/admin.js` (POST ops/config), tests.
`apps/kiosk`: `admin.js` (toggle section), `api.js` (client calls),
`vite.config.js` (dev API), `styles.css`, tests.
