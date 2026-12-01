# Apply progress — landing-home

## Applied
- New `screens/landing.js`: poster-style page — wordmark, headline
  with lime-highlighted "EXISTIR.", italic subline, two-paragraph
  intro card, three RETO cards (numbered circles + codename +
  tagline + description, driven by the `experiences` registry),
  CTA "¡Comienza tu experiencia!" → `#/experiences`, dark footer strip with the
  tagline (Panel logo moved to the header per review).
- Router: `#/landing` route; `entryRoute()` returns `#/landing` when
  there is no session/pick; unmatched-hash mapping resolves it.
  Internal bounces (login without pick, session-guard) keep going to
  `#/experiences` as before.
- i18n: `landing.*` keys es + en (headline, sub, paragraphs,
  challenge label, card tags/descs, CTA, tagline).
- `main.css`: `.landing-*` block + `--color-lime` accent; two-column
  intro and 3-col cards collapse to one column under 720px.
- Prize line and stand paragraph omitted per confirmation.

## Verification
- `npm test` (apps/experience): 261 passed (3 new landing tests)
- `npm run build`: OK

## Post-review tweaks
- Header: Panel logo top-left + A11y wordmark top-right; footer
  keeps only the centered tagline on the dark strip.
- Title font reduced to clamp(1.8rem, 4.2vw, 3.1rem); subline
  max-width removed so it renders on a single line.
