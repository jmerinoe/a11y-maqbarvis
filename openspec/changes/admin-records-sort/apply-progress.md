# Apply Progress: Sortable records table in the kiosk admin

Applied 2026-11-30. Two milestones; all tasks completed.

## M1 — Sort state & comparator (kiosk admin)

- T1.1 `admin.js` — `SORT_COLUMNS` map (`user`/`experienceId` → str asc, `routeMinutes`/`elapsedMs` → num asc, `endedAt` → date desc) and `recordsSort` module state defaulting to `{ key: 'endedAt', dir: 'desc' }`, plus `sortRecords`: stable sort where null/empty/unparseable values always land last regardless of direction; `endedAt` compares via `Date.parse`.
- T1.2 `admin.js` — `shown` pipeline: filter (experience + result) → `sortRecords` → render. `Registros (N)` count unchanged.
- T1.3 `admin.js` — `sortTh(key, label)` renders each sortable `<th>` as a `<button class="admin-sort" data-key>` with an arrow span (`▲`/`▼` active, muted `↕` inactive, `aria-hidden`); `aria-sort` on the active column only. `Acciones` stays a plain `<th>`. Click handling in `bindAdmin`: same key toggles `dir`, new key takes the column default.
- T1.4 `styles.css` — `.admin-sort` inherits the `th` typography (uppercase, tracking) with hover highlight; `.sort-arrow` muted `#41538f`, accent `#22e6ff` when `.active`.

## M2 — Verification & docs

- T2.1 `kiosk.test.js` — 4 new tests: default `endedAt` desc order + `aria-sort="descending"` on Fin; Tiempo click → asc, repeat click → desc; Participante → alphabetical + `aria-sort="ascending"`; Ruta keeps rows without `routeMinutes` last under both directions. The last test restores the default sort for later tests (module state persists across the file, like the filters).
- T2.2 `npm test` — 254 + 38 + 14 green; `npm run build` green.
- T2.3 This file + `verify-report.md`.
