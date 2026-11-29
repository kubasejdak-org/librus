# Testing

Use Vitest for business logic, validation and calculations; Vitest + fake-indexeddb for repository integration,
transactions, migrations and backup; Playwright for end-to-end flows and offline persistence. No mandated TDD or
arbitrary coverage threshold. Add tests alongside features and run all checks in PR CI. Physical tablet testing
supplements automated tests, especially PWA installation and updates.

## Critical scenarios

- Stage 0: two deployed builds, install, offline relaunch, safe automatic update, persisted data, correct build
  identifier; exercise unsaved form and multiple open clients where possible.
- Foundation: empty first launch, class/student creation, PIN change and parent gates, reload/offline persistence,
  backup round-trip.
- Diary: manual lesson selection, attendance correction, grades with modifiers, daily grouping, student history,
  free-text remarks/praise.
- Organization: homework completion, calendar navigation and assessment display, mailto encoding and recipient
  selection. Test preparation, not external delivery.
- Year completion: points arithmetic, final conduct values, promotion/repetition, preserved historical enrollments, PDF
  content and blank handwritten fields.
- Data safety: archive/restore, every reset scope, cancellation, full reset PIN, malformed/unsupported backup rejection
  without data loss, old schema migration, transaction failure rollback.
- UX: tablet portrait/landscape, phone and desktop, keyboard focus, touch targets, readable Polish labels, no color-only
  status, offline assets.

Use fictional fixtures only. Report commands, outcomes, failures and physical-device checks not yet performed. Browser
automation cannot establish actual installed-PWA behavior on the target tablet. No tests have been executed yet because
implementation has not started.
