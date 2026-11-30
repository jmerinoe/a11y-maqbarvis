# ranking-action-labels

## Summary

Rename the ranking-screen actions and add an explanation for the
barrier-free replay:

- "Nuevo participante" → **"Iniciar otra experiencia"** (i18n es+en).
- "Repetir misión sin barreras" keeps its label and gains a visible
  note: «Al pulsar el botón "Repetir misión sin barreras", podrás
  volver a realizar la experiencia sin barreras y comprobar cómo
  cambia la experiencia de usuario cuando el contenido se presenta
  de forma accesible.»

## Motivation

The replay button's purpose is not obvious to participants: it
re-runs the same experience with the accessibility barriers removed.
An always-visible caption explains it without relying on tooltips —
fitting for an accessibility-showcase app.

## Scope

- `apps/experience/src/i18n/es.js` + `en.js`: rename
  `ranking.newParticipant`, add `ranking.retryNote` (es+en).
- `apps/experience/src/screens/ranking.js`: render the note below
  `.ranking-actions` (only when the retry button exists).
- `apps/experience/src/styles/main.css`: `.ranking-note` muted
  small-text style.
- Tests + docs updates.

## Out of scope

- Changing the button labels' position or the replay flow itself.
