# Spec: Blind Buy black overlay + admin toggle + new instructions

Change slug: `blind-buy-overlay`

## Requirements

### REQ-1030-01: Black overlay during the run

**When** a registered participant presses Continuar in the screen-reader
experience and the blind mode is enabled, **then** a full-screen black layer
covers the page until the run ends (congrats, abandon or exit). The timer and
the "Me rindo" button remain visible and operable on top of the overlay, and
dialogs (abandon, congrats) still display above it.

### REQ-1030-02: Admin toggle

**When** an admin flips the "Modo ciego (BLIND BUY)" control in the kiosk
admin, **then** the server persists the `blindOverlay` flag and subsequent
registrations honor it: enabled → overlay on, disabled → no overlay.

### REQ-1030-03: Config endpoints

**When** `GET /api/config` is called, **then** it returns the persisted
`blindOverlay` flag (default `true`). **When** `POST /api/ops/config` is
called with a valid admin PIN and a boolean `blindOverlay`, **then** the flag
is persisted; without the PIN or with a non-boolean value it is rejected.

### REQ-1030-04: New instructions

**When** the instructions render for the screen-reader experience, **then**:

- The objective shows the new text recommending NVDA with "aquí" linking to
  `https://nvda.es/descargas/descarga-de-nvda/`.
- With the overlay enabled, the objective also explains the screen turns
  black on Continuar.
- The "¡No estarás solo/a!…" paragraph is gone (both modes).
- "aparezca el mensaje" reads "escuches el mensaje".
- With the overlay enabled, the closing line is "¡Que empiece el reto!"; the
  competition and cascos/antifaz paragraphs only appear when it is disabled.

### REQ-1030-05: Scope

**When** any other experience runs or the flag is disabled, **then** nothing
changes visually — no overlay, base instructions.

## Acceptance criteria

1. Register → Continuar → page is black; timer + give-up usable; SR still
   navigates.
2. Finish the purchase → congrats visible (overlay gone); abandon → dialog
   visible over/without the overlay.
3. Admin toggle off → next registration runs sighted; toggle on → blind again.
4. `GET /api/config` fresh deploy → `{ blindOverlay: true }`.
5. Instructions show the NVDA link and, blind mode on, the black-screen
   paragraph + "¡Que empiece el reto!".
