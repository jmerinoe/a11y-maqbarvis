# congrats-delay-3s

## Summary

Reduce the delay before the success dialog appears on the BLIND BUY
order-confirmation screen from 4 s to 3 s, and fix the stale
"~5 s" comment.

## Motivation

The participant must wait on the confirmation page before the
congrats popup; 3 s is enough to perceive the purchase completed
without dragging.

## Scope

- `apps/experience/src/experiences/screen-reader/screens/confirmation.js`:
  `setTimeout` 4000 → 3000 and comment update.
- Tests + docs.

## Out of scope

- Changing the delay for other experiences (none exist — BLIND BUY is
  the only one using `faro-pending-congrats`).
