# Apply Progress: Restructure the ranking admin into three screens

Applied 2026-11-30. Two milestones; all tasks completed.

## M1 — Screens & nav (kiosk admin)

- T1.1 `admin.js` — `ADMIN_SECTIONS` map (`general`/`kiosko`/`experiencias`) +
  `adminSection` module state; `renderAdmin` composes a `sections` object with
  one HTML fragment per screen and renders only the active one below a
  `.admin-nav` bar (`aria-current="page"` + `.active` on the current entry).
- T1.2 `admin.js` — page `h1` and the PIN-gate card read "Administración A11y
  Experience Center"; the blind section moved under Experiencias as "Blind
  Buy" with the toggle labelled "Modo no visual: Activado|Desactivado" (same
  `blind-toggle` id and API flag); the video section heading reads
  "Visualización".
- T1.3 `admin.js` — `bindAdmin` uses an `on(id, ev, fn)` guard helper and
  wraps the add-form sync and the whole video block in presence checks; nav
  clicks swap `adminSection` and re-render.
- T1.4 `styles.css` — `.admin-nav`/`.admin-nav-btn` tab styles (muted labels,
  cyan underline on the active entry).

## M2 — Verification & docs

- T2.1 `kiosk.test.js` — +2 nav tests (bar renders General-first, screens
  switch and restore); the blind-toggle and video tests now navigate to their
  screen first and return to General afterwards (module state persists across
  the file). `kiosk-a11y.test.js` — theme test navigates to Kiosko and back.
- T2.2 `npm test` — 258 + 42 + 19 green; `npm run build` green.
- T2.3 This file + `verify-report.md`.
