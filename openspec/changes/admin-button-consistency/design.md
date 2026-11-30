# Design: Admin button consistency

Extend the existing shared rule (currently `.admin-actions button,
.admin-header button, .reset-exp, .theme-btn`) to cover `.admin-back` and
`.admin-refresh`, so every non-primary admin control renders the same ghost
button: `rgba(20,28,54,0.55)` background, `1px solid #1c2a52`,
`border-radius: 6px`, `padding: 0.35rem 0.7rem`, hover border `#22e6ff`.

`.admin-back` is an `<a>` — it additionally gets `display: inline-block` and
`text-decoration: none`. Its `margin-right` drops to `0.4rem` to match button
spacing. `.btn-primary` (filled cyan) stays the visual accent for primary
actions (Añadir, Entrar).
