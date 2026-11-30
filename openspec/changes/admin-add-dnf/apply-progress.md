# Apply Progress: Add DNF records from the kiosk admin

Applied 2026-11-30. Single milestone per module; all tasks completed.

## M1 — Add form (kiosk)

- T1.1 `admin.js` — `#add-result` select added after `#add-exp`: `—` (empty value, default) and `DNF` (`abandoned`), with an sr-only label like the other fields.
- T1.2 `admin.js` — submit spreads `...(result ? { result } : {})` into the `adminAdd` payload, so `result: 'abandoned'` only travels when DNF is explicitly chosen; the default path sends no `result` key at all.

## M2 — Verification & docs

- T2.1 `kiosk.test.js` — three tests: select renders with `['', 'abandoned']` options and empty default; DNF submit calls `adminAdd` with `result: 'abandoned'`; default submit sends a payload without a `result` property (mock call history accumulates — assertions use the last call).
- T2.2 `npm test` + `npm run build` — green across the three workspaces.
- T2.3 This file + `verify-report.md`.

No API or dev-API changes were needed — both already pass `body.result || 'completed'` through.
