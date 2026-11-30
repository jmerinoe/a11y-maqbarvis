# Spec: Filter records by experience in the kiosk admin

## Purpose

The kiosk admin records table SHALL offer an experience filter that narrows the displayed rows to a single experience or shows all of them, without altering the stored data.

## Requirements

### REQ-970-01: Filter select
The records section SHALL contain a select with an option per experience (`EXPERIENCE_IDS`) plus a "Todas" option selected by default. The select SHALL have an accessible label.

### REQ-970-02: Filtered display
When an experience is selected, the table SHALL show only rows whose `experienceId` matches, and the `Registros (N)` count SHALL reflect the filtered number. When "Todas" is selected, every record SHALL be listed.

### REQ-970-03: Filter persistence within the view
The active filter SHALL be preserved across admin re-renders (add, edit, delete, refresh) until the admin leaves the page or reloads.

### REQ-970-04: Unaffected actions
Edit and delete actions SHALL keep working on filtered rows, resolving records by `partitionKey`/`rowKey` against the complete result set.

## Scenarios

### Scenario: Filtering to one experience
- **Given** records exist for `screen-reader` and `chromatic`
- **When** the admin selects `chromatic` in the filter
- **Then** only chromatic rows are listed and the count shows the chromatic number

### Scenario: Filter survives a record action
- **Given** the filter is set to `chromatic`
- **When** the admin deletes a chromatic record
- **Then** the re-rendered table still shows only chromatic rows

### Scenario: Empty filter result
- **Given** no `comprehension` records exist
- **When** the admin selects `comprehension`
- **Then** the table shows `Sin registros` and count `Registros (0)`
