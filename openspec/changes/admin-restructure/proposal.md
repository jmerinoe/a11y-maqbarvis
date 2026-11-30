# Proposal: Restructure the ranking admin into three screens

## Problem

The admin page has grown section by section into a long scroll: Añadir
registro, Registros (filters + sortable table), Modo ciego, Tema de pantalla,
Vídeo, Resetear. The operational content (records — used constantly during
the event) is mixed with configuration the operator touches once at setup.
The page title also no longer reflects what it manages.

## Change

### Rename

- Page title → **Administración A11y Experience Center** (PIN gate card too).
- "Modo ciego (BLIND BUY)" → the toggle is renamed **Modo no visual** under
  the **Blind Buy** experience card.

### Three sub-screens

A navigation bar under the header with three entries; each shows one screen
(the rest of the DOM is not rendered):

| Screen | Contents |
|--------|----------|
| **General** (default) | Añadir registro + Registros (filter bar + sortable table) |
| **Kiosko** | Tema de pantalla + Vídeo (visualización) + Resetear |
| **Experiencias** | Blind Buy → Modo no visual toggle |

- Module-level `adminSection` state survives re-renders (like filters/sort);
  defaults to `general` on page load.
- Nav buttons use `aria-current="page"` on the active entry; inactive
  sections are not rendered at all (avoids duplicate `id`s and stale
  bindings).
- No router changes — still `#/admin`; the nav is in-view state, consistent
  with how the whole admin re-renders wholesale.

## Out of scope

- Hash sub-routes (`#/admin/kiosko`) — adds plumbing for little gain; the
  admin already behaves as a single gated view.
- Renaming the API flag (`blindOverlay`) or experience id — internal names
  stay; only labels change.
- New functionality — pure reorganization.

## Impact

`apps/kiosk/src/admin.js` (nav + section grouping + titles),
`apps/kiosk/src/styles.css` (nav styles), `kiosk.test.js` /
`kiosk-a11y.test.js` (selector updates + nav tests).
