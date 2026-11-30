# Design: Admin restructure into three sub-screens

## Navigation

Module state:

```js
let adminSection = 'general'; // 'general' | 'kiosko' | 'experiencias'
```

Header layout:

```html
<header class="admin-header">
  <h1>Administración A11y Experience Center</h1>
  <div>← Ranking · Cerrar sesión</div>
</header>
<nav class="admin-nav" aria-label="Secciones de administración">
  <button data-section="general"     aria-current="page">General</button>
  <button data-section="kiosko">Kiosko</button>
  <button data-section="experiencias">Experiencias</button>
</nav>
```

- Nav click → `adminSection = key` → `renderAdmin(app)`.
- Only the active screen's markup renders — `bindAdmin` handlers attach to
  whatever exists (`getElementById` guards already assume presence).
- `aria-current="page"` on the active button; `.active` class for styling.

## Screens

**General** — `admin-add` section + records section (filter bar + table)
unchanged.

**Kiosko** — `admin-theme` + `admin-video` + `admin-reset` unchanged; order:
Tema, Visualización (Vídeo), Resetear.

**Experiencias** — the blind section becomes a per-experience block so more
experiences can hang here later:

```html
<section class="admin-blind">
  <h2>Blind Buy</h2>
  <button id="blind-toggle" role="switch" aria-checked="…">
    <span class="admin-toggle-state">Modo no visual: Activado|Desactivado</span>
  </button>
  <p class="admin-theme-note">…pantalla completamente negra desde Continuar
    hasta el mensaje de enhorabuena…</p>
</section>
```

## DOM/build details

- `renderAdmin` builds the section markup per screen: a small map keeps
  `app.innerHTML` readable — `sections[adminSection]()` returning the HTML
  fragment.
- `bindAdmin` binds by id presence (sort buttons, filters, refresh, blind
  toggle, theme buttons, video form, reset buttons, add/edit forms) — every
  binding is already guarded by the element existing since re-renders vary;
  verify each `getElementById` is wrapped.
- Focus return stays on the `h1`.

## Styles

`.admin-nav` — tab-like row: bottom-bordered buttons, accent underline +
brighter text on `.active`. Reuses the admin color tokens.
