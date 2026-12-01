# Spec: landing-home

## REQ-1090-01 — Route & entry
- `#/landing` renders the landing for any visitor (public route).
- With no session, the app entry (`initRouter`/`entryRoute`) points to
  `#/landing` instead of `#/experiences`.
- The CTA navigates to `#/experiences`; arriving there still clears a
  stale session as today.

## REQ-1090-02 — Content
- Wordmark "A11y Experience Center", headline with lime-highlighted
  "EXISTIR.", italic subline, the two intro paragraphs, three RETO
  cards (number circle + codename + tagline + description) matching
  the poster copy, CTA button "¡Comienza tu experiencia!",
  dark footer with Panel logo +
  "Más accesibilidad. Más posibilidades.".
- All copy via i18n keys, es + en.

## REQ-1090-03 — Style & a11y
- Poster-like look: cream background, black heavy uppercase title,
  lime highlight, numbered black circles, rounded cards, dark footer.
- Semantic structure (h1, sections), CTA focusable with visible
  focus; responsive single-column fallback on narrow screens.
