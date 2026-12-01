# landing-home

## Summary

New landing page shown **before** the experience picker, styled after
the A11y Experience Center poster: big uppercase headline with a lime
highlight ("HAY RETOS QUE NO DEBERÍAN EXISTIR."), italic subline,
two intro paragraphs, three numbered "RETO" cards (BLIND BUY /
COLOR TRAP / DECIPHER MODE), a CTA button to `#/experiences`, and the
Panel logo.

## Motivation

The app opens directly on the picker; the event needs a branded entry
that frames the purpose of the three challenges.

## Route

- New route `#/landing`, registered before the existing patterns.
- `entryRoute()` returns `#/landing` when there is no session/pick —
  the landing is the public entry point.
- `#/experiences` keeps its session-clearing behaviour; "Iniciar otra
  experiencia" still lands on the picker directly (no detour through
  the landing for returning participants).
- Landing is a public screen (not in `SESSION_ROUTES`).

## Content (es — from the poster)

- Wordmark: **A11y | Experience Center**
- H1: `HAY RETOS QUE NO DEBERÍAN` + `EXISTIR.` with lime highlight.
- Sub (italic): *Descubre qué ocurre cuando un producto digital se
  convierte en una barrera.*
- P1: "Lo que para ti puede parecer sencillo, para otras personas
  puede convertirse en una barrera."
- P2: "En nuestro A11y Experience Center podrás vivir, en primera
  persona, diferentes retos y descubrir cómo las decisiones de
  diseño, desarrollo y calidad pueden facilitar o dificultar el
  acceso a un producto digital."
- Cards — numbered black circles "RETO 1/2/3":
  1. **BLIND BUY** · *Compra a oscuras* — Completa una compra usando
     solo el lector de pantalla.
  2. **COLOR TRAP** · *Ruta en Gris* — Encuentra la ruta correcta sin
     poder utilizar el color como referencia.
  3. **DECIPHER MODE** · *¿Entiendes esta web?* — Completa el reto en
     una web que parece escrita para que nadie la entienda.
- CTA button → `#/experiences`: **"¡Comienza tu experiencia!"**
- Footer strip (dark, like the poster): panel-logo.jpg + tagline
  "Más accesibilidad. Más posibilidades."
- Excluded per request: the stand/participation paragraph and the
  prize note ("Los mejores resultados tendrán premio.").
- en: parallel translations of all copy.

## Style

Reuse the existing cream palette (`--color-bg: #faf9f7`); add a lime
accent var for the highlight + card accents; heavy uppercase
headline with tight leading; rounded cards; dark footer strip —
matching the poster's look within the app's design system.

## Files

- New `apps/experience/src/screens/landing.js` + `.landing-*` styles
  in `main.css`; route + renderer wiring in `router.js` /
  `screens/index.js`; i18n keys es+en; tests; docs.

## Out of scope

- Illustrations/photos from the poster (headphones collage, cart
  sketch) — typography + cards only.
- Changing the picker itself.

## Decisions (confirmed)
- Prize line omitted.
- CTA label: "¡Comienza tu experiencia!" (en: "Start your experience!").
