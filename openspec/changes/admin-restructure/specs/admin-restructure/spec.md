# Spec: Restructure the ranking admin into three screens

Change slug: `admin-restructure`

## Requirements

### REQ-1040-01: Title

**When** the admin renders (PIN gate and the panel itself), **then** its
title reads "Administración A11y Experience Center".

### REQ-1040-02: Section navigation

**When** the admin panel renders, **then** a navigation bar offers three
entries — General, Kiosko, Experiencias — with `aria-current="page"` on the
active one, and only the active screen's content is rendered.

### REQ-1040-03: Screen contents

**When** a nav entry is selected, **then**:

- **General** (default) shows Añadir registro + Registros (filters, sorting,
  actions — all working).
- **Kiosko** shows Tema de pantalla, Visualización (Vídeo) and Resetear.
- **Experiencias** shows the Blind Buy block with the **Modo no visual**
  toggle (same switch behavior as before, renamed).

### REQ-1040-04: Persistence

**When** an action re-renders the view (add/edit/delete/sort/filter/toggle),
**then** the active screen and all its state are preserved; the section
defaults to General on a fresh load.

## Acceptance criteria

1. `#/admin` → title "Administración A11y Experience Center", General screen
   active.
2. Records CRUD, filters and sorting behave exactly as before on General.
3. Kiosko screen → theme buttons, video form, reset buttons all functional.
4. Experiencias screen → "Modo no visual" toggle flips `blindOverlay` as
   before.
5. Actions performed inside a screen keep the user on that screen.
