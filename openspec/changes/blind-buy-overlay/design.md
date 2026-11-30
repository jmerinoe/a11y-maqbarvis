# Design: Blind Buy black overlay

## Overlay lifecycle

`#blind-overlay` is appended to `document.body` (outside `#app`, which is
rewritten on every navigation — same pattern as `#experience-hud`).

- `mountBlindOverlay()` → creates `<div id="blind-overlay" aria-hidden="true">`.
  `aria-hidden` because the layer carries no content; it does NOT hide the
  page from screen readers (the point is the opposite — AT keeps working).
- `unmountBlindOverlay()` → removes it.
- `mountExperienceTimer` mounts the overlay when
  `getSession()?.blindOverlay === true`; `stopExperienceTimer` always
  removes it. Every exit path (abandon dialog, successful checkout, mission
  exit, replay HUD) already calls `stopExperienceTimer`, so the overlay can
  never outlive a run.
- Clicking **Continuar** in `instructions.js` → `markTimerStarted` +
  `mountExperienceTimer` → overlay appears exactly when the run starts.

CSS:

```css
#blind-overlay { position: fixed; inset: 0; background: #000; z-index: 9000; }
```

HUD (9999) and dialogs (10000) stay above; page content (max ~3000) is hidden.
The overlay captures pointer events on hidden content implicitly (it is the
top element below the HUD) — keyboard/screen-reader navigation is untouched.

## Server flag

New `settings` table (pk `global`, rk `<key>`):

- `getSetting(key)` / `setSetting(key, value)` in `lib/table.js`
  (`getEntity` → `value`, `upsertEntity` Merge).
- `GET /api/config` → `{ blindOverlay: <bool> }`; missing row ⇒ `true`.
- `POST /api/ops/config` — `requireAdminPin`, body `{ blindOverlay: boolean }`
  (validated), upserts, returns `200 { ok, blindOverlay }`.
- Dev API: in-memory `blindOverlay = true` + both endpoints (POST checks PIN).

## Experience wiring

- `api/client.js`: `apiGetConfig()` → `GET /api/config` → parsed `{ blindOverlay }`;
  on error/offline resolve `{ blindOverlay: true }` (fail-closed to the
  intended event mode).
- `login.js` submit: after `registerOpenRun`, `setSession({ …, blindOverlay:
  session.experienceId === 'screen-reader' && cfg.blindOverlay })`. Stored on
  the session → survives a mid-run reload (sessionStorage).
- `mountExperienceTimer` reads the flag — no async fetch at timer time.

## Instructions variants

`data/experiences.js` (screen-reader entry, `es` + `en`):

- `objective` → new paragraph (NVDA link `<a href="https://nvda.es/descargas/descarga-de-nvda/">aquí</a>`).
- `objectiveBlind` → objective + the "Al pulsar Continuar…" paragraph.
- `missionOutro` → minus "¡No estarás solo/a!…"; "aparezca"→"escuches";
  competition + cascos paragraphs kept.
- `missionOutroBlind` → minus competition/cascos; closing "¡Que empiece el reto!".

`instructions.js`: `pick(field)` chooses `experience[field + 'Blind']` when
`session.blindOverlay`, else the base field.

## Kiosk admin toggle

New section in `admin.js`:

```html
<section class="admin-blind">
  <h2>Modo ciego (BLIND BUY)</h2>
  <button id="blind-toggle" class="admin-toggle" aria-pressed="true|false">
    Activado|Desactivado
  </button>
</section>
```

`renderAdmin` fetches `apiGetConfig()` alongside `adminResults`; the button
POSTs `adminSetConfig({ blindOverlay: !current })` and re-renders with a
notice. `api.js` gains `getConfig` + `adminSetConfig`.

## Edge cases

- Reload mid-run: session flag persists → next `mountExperienceTimer` remounts
  the overlay.
- Replay mode (`mountReplayHud`): no timer, no overlay — replays are staff-
  assisted; the flag still applies if a fresh run starts.
- Admin flip during a run: next registration picks it up.
