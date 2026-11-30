# Tasks: Sortable records table in the kiosk admin

## M1 — Sort state & comparator (kiosk admin)

- [x] T1.1 `admin.js`: `recordsSort` module state (`{ key: 'endedAt', dir: 'desc' }`) + `sortRecords` comparator (string/number/ISO, nulls last)
- [x] T1.2 `admin.js`: apply sort in `shown` pipeline after the filters
- [x] T1.3 `admin.js`: sortable `<th>` markup — button + `data-key` + arrow span + `aria-sort` on the active column; click handler (same key toggles, new key uses column default)
- [x] T1.4 `styles.css`: `.admin-sort` button + `.sort-arrow` styles consistent with the admin look

## M2 — Verification & docs

- [x] T2.1 `kiosk.test.js`: default endedAt desc order; click toggles direction; alpha sort by Participante; `aria-sort`; nulls last; sort survives re-renders
- [x] T2.2 `npm test` + `npm run build` green (254 + 38 + 14 tests)
- [x] T2.3 `apply-progress.md` + `verify-report.md`
