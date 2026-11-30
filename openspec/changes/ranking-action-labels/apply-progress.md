# Apply progress — ranking-action-labels

## Applied
- i18n: `ranking.newParticipant` renamed to "Iniciar otra experiencia"
  / "Start another experience" (es/en); new `ranking.retryNote` key
  with the explanation text (es/en).
- `ranking.js`: renders `<p class="ranking-note">` above
  `.ranking-actions` whenever the retry button is present.
- `main.css`: `.ranking-note` — muted color, 0.85rem italic, max-width 42rem.
  Note text amended twice; final es: "...podrás volver a realizar la
  experiencia sin encontrarte con las barreras objetivo de la
  experiencia y comprobar cómo cambia la experiencia de
  usuario." / en: "...without encountering the barriers targeted
  by the experience and see how the user experience changes."
- Note: the replay HUD button shares `ranking.newParticipant`, so it
  now also reads "Iniciar otra experiencia" (same action — exits to
  the picker). Comments updated.
- Tests: label expectations updated in `retry-mission.test.js` and
  `user-experience-timer.test.js`; added `.ranking-note` assertions.

## Verification
- `npm test` (apps/experience): 258 passed
- `npm run build`: OK
