# Proposal: Consistent secondary buttons in the admin

## Problem

Three admin controls use three different looks: `Actualizar` (`.admin-refresh`)
has no styles at all and renders the native browser button; `← Ranking`
(`.admin-back`) is a plain text link; `Cerrar sesión` uses the shared ghost
button style. The result is a mismatched header/toolbar.

## Change

Unify all secondary admin controls on the existing ghost-button style
(dark translucent background, `#1c2a52` border, `#22e6ff` border on hover):

- `.admin-refresh` joins the shared button rule.
- `.admin-back` becomes a button-styled link (padding, border, no underline).
- `.admin-header button` (Cerrar sesión) keeps the same style.

## Impact

`apps/kiosk/src/styles.css` only. No markup or logic changes.
