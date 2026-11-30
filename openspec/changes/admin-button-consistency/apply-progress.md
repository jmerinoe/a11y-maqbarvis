# Apply Progress: Consistent secondary buttons in the admin

Applied 2026-11-30. Single-milestone CSS change, completed.

- T1 `styles.css` — the shared ghost-button rule now covers `.admin-back` and
  `.admin-refresh`; `.admin-back` renders as a button (`inline-block`, no
  underline, same padding/border). `.admin-header button:hover` added to the
  hover list so Cerrar sesión also gets the cyan border.
- T2 `npm run build` + kiosk suite green (42 tests — pure CSS, no logic touched).
- T3 This file + `verify-report.md`.
- T4 `styles.css` — `font: inherit` on both header controls so `← Ranking`
  (anchor, inherits body font) and `Cerrar sesión` (button, UA font) render
  identical size/type.
