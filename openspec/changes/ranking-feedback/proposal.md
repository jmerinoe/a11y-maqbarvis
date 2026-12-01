# ranking-feedback

## Summary

Feedback prompt + "Enviar tu feedback" button on the ranking screen
(the shared screen covers the three experiences). The button opens
the user's mail client via `mailto:belen.gomez@panel.es` with a
pre-filled subject ("Feedback A11y Experience Center — <experiencia>").

## Motivation

Collect qualitative impressions right after the participant sees
their ranking position.

## Copy (es)

"Nos encantaría conocer qué te ha parecido esta experiencia: ¿te ha
sorprendido? ¿te ha frustrado? ¿te ha hecho ver las cosas de otra
manera? ¿hay algo que mejorarías?
¡Cuéntanoslo! Nos interesa lo bueno, lo mejorable y hasta lo que no
te ha convencido. Todo suma."

en: parallel translation.

## Design

- Placement: between the table and the `.ranking-note`/actions —
  a `.feedback-block` with the paragraph + a secondary-style button.
- `mailto:` link — no backend needed; works wherever a mail client
  exists. On a bare kiosk without one it degrades to "no handler"
  (acceptable for an event).
- i18n keys es+en; experience name interpolated into the subject.

## Files

- `screens/ranking.js`: render the block (always visible, not only
  with session — participants without a run can also give feedback?
  → decision: show it whenever the ranking is rendered).
- `main.css`: `.feedback-block` style.
- i18n + tests + docs.

## Out of scope

- Backend-sent email (requires SMTP/SendGrid in the Function App);
  mailto is the agreed mechanism.
