# Proposal: Remove the "¡No estarás solo/a!" paragraph from instructions

## Change

Delete the assistance paragraph from `missionOutro` in the `chromatic` and
`comprehension` experiences — Spanish and English — matching the removal
already done for screen-reader.

## Impact

`apps/experience/src/data/experiences.js` only. Tests that assert the copy
may need updating.
