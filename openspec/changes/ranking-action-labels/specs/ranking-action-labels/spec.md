# Spec: ranking-action-labels

## REQ-1070-01 — Renamed actions
- "Nuevo participante" becomes "Iniciar otra experiencia"
  (en: "Start another experience").
- The retry button label is unchanged.

## REQ-1070-02 — Retry explanation note
- A note appears above the actions row, only when the retry button is
  rendered (session + experience present).
- es: «Al pulsar el botón "Repetir misión sin barreras", podrás volver
  a realizar la experiencia sin barreras y comprobar cómo cambia la
  experiencia de usuario sin encontrarte con las barreras objetivo
  de la experiencia y comprobar cómo cambia la experiencia
  de usuario.»
- en: 'By pressing "Retry mission without barriers" you can run the
  experience again barrier-free and see how the user experience
  changes without encountering the barriers targeted by the
  experience and see how the user experience changes.'
- Rendered as a `<p class="ranking-note">` — always visible, announced
  to screen readers as regular text.

## REQ-1070-03 — Styling
- `.ranking-note`: muted color, 0.85rem italic, consistent with the
  app's secondary text; sits above `.ranking-actions`.
