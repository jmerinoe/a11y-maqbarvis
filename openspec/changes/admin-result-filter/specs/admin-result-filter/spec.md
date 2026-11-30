# Spec: Filter records by result + reorganize the records section

## Purpose

The kiosk admin records table SHALL offer a result filter — Todos, Éxito (`completed`), DNF (`abandoned`), DES (`desisted`) — that combines with the experience filter, and the filter controls SHALL live in a dedicated toolbar above the table so the section stays clean.

## Requirements

### REQ-980-01: Result filter select
The records section SHALL contain a result select with exactly four options: "Todos" (default), "Éxito" (`completed`), "DNF" (`abandoned`), "DES" (`desisted`).

### REQ-980-02: Combined filtering
When both filters are active, the table SHALL show only rows matching experience AND result. Records without a `result` field SHALL count as `completed`. The `Registros (N)` count SHALL reflect the filtered number.

### REQ-980-03: Filter bar layout
The experience select, result select and the `Actualizar` button SHALL be grouped in a `.admin-filters` toolbar above the table with visible labels ("Experiencia", "Resultado"); the section heading SHALL be a plain `Registros (N)`.

### REQ-980-04: Persistence and actions
Both filters SHALL survive admin re-renders (add, edit, delete, refresh) until the page reloads; edit/delete SHALL keep resolving against the complete result set.

## Scenarios

### Scenario: Filter by outcome only
- **Given** records with mixed results across experiences
- **When** the admin selects `DES`
- **Then** only `desisted` rows are listed and the count matches

### Scenario: Combined filters
- **Given** the filter `chromatic` + `desisted`
- **When** both selects are applied
- **Then** only chromatic desisted rows appear; other chromatic or other desisted rows are hidden

### Scenario: Filters survive an action
- **Given** `chromatic` + `DNF` are selected
- **When** the admin deletes a row
- **Then** the re-rendered table keeps both filters applied
