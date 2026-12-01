# Apply progress — ranking-feedback

## Applied
- i18n: `feedback.p1/p2/cta/subject` es + en (typos in the supplied
  copy fixed: "soprendido"→"sorprendido", "que te ha"→"qué te ha",
  "¿Te ha"→"¿te ha").
- `ranking.js`: `.feedback-block` between the table and the retry
  note/actions — two paragraphs + mailto button; subject
  "Feedback A11y Experience Center — <experience name>" when a
  session experience exists, generic otherwise. Always rendered.
- `main.css`: `.feedback-block` cream box (same `var(--color-bg)`
  as the home cards), `.feedback-cta` secondary button.
- Test: retry-mission asserts block, mailto recipient + subject.

## Verification
- `npm test` (apps/experience): 265 passed
- `npm run build`: OK
