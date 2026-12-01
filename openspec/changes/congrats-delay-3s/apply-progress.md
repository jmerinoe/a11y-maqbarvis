# Apply progress — congrats-delay-3s

## Applied
- `confirmation.js`: `setTimeout` 4000 → 3000 ms; comment "~5 s" →
  "~3 s".
- `user-experience-timer.test.js`: three tests updated to the 3 s
  delay; first test now asserts the boundary (dialog absent at
  2999 ms, present at 3000 ms).

## Verification
- `npm test` (apps/experience): 258 passed
- `npm run build`: OK
