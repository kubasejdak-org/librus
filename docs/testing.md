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
automation cannot establish actual installed-PWA behavior on the target tablet.

## Running checks

`pnpm lint`, `pnpm test` (Vitest) and `pnpm test:e2e` (Playwright). The e2e command builds two builds with different
identifiers and serves them from a local server under `/librus/`, which allows exercising offline launch, persistence,
and updates with and without unsaved edits. `pnpm dev:phone` serves the app over HTTPS on the local network (port 5180)
for trying changes on a phone on the same Wi-Fi without deploying; use the laptop's IP address and accept the
self-signed certificate warning. It cannot test installation, offline use or updates, which need the deployed build. If
port 4173 is busy (for example forwarded by an IDE), set `E2E_PORT` to another port. Headless Chromium does not replace
the physical-device checks below.

## Refinement checks on devices

Use fictional data and record the device, browser, build identifier and observations. Run the layout checks in portrait
and landscape. Use an installed build for offline and background behavior.

1. In "Klasy", create a class by typing a name and a second one with "Wybierz z siatki". In "Uczniowie", check the
   suggested register number, change it, then edit, remove and restore the student.
2. In "Przedmioty", add a subject and assign it to two classes. Unassign it from one, then remove and restore it from
   the global list. Verify the other assignment returns and that earlier grades and lessons retain the subject name.
3. In "Ustawienia" → "Wygląd", change both colors. Check the calendar and buttons after reloading.
4. Configure the user PIN, start editing a form and send the app to the background twice. On each return, use "Podaj
   kod" to enter the PIN. Test the keypad's erase action, rejection of a wrong code and restoration of the draft.
5. In a separate test profile, cancel a class deletion, then confirm it. Verify other classes are still present. Cancel
   a full reset and try an incorrect parent PIN before confirming it with the correct PIN. Verify the initial state.

The [roster](../e2e/roster.spec.ts), [subjects](../e2e/subjects.spec.ts), [settings](../e2e/settings.spec.ts) and
[unlock](../e2e/lock.spec.ts) scenarios cover the main browser flows. Repository tests cover subject unassignment,
historical references, schema upgrades and old backup imports. Physical-device acceptance of these refinements remains
pending.

## Stage 4 manual acceptance on devices

Use the installed app; record device, browser, PDF viewer, build identifiers and observations.

1. In "Koniec roku" for a class, enter final grades, conduct and points (positive and negative) for some students and
   record promotion or repeat decisions; check the points total.
2. Download a certificate and a trip card, also while offline. Open them on the device: check Polish characters, that
   first and last name are blank on the certificate, and print one on paper to check the layout.
3. Start the next school year: the wizard asks for a decision for every student and a new class name for promoted
   students; leave one student out, let one repeat, promote the rest, and copy subjects and the timetable.
4. After the transition check the new classes, rosters and subjects, that the old year's records still exist (via a
   backup export), and that the settings show the new year.
5. Export a backup before and after the transition and import it elsewhere; the Stage 4 data must be restored.

Not yet performed: all of the above on physical devices.

## Stage 3 manual acceptance on devices

Use the installed app; record device, browser, mail client, build identifiers and observations.

1. Add a homework with a deadline, mark students as done and not done; edit and delete it.
2. Announce a test and a quiz; check that both appear in the calendar on their dates, together with a custom event
   (create, edit, delete), and that month and year navigation work.
3. In Settings (parent PIN if set) add parent addresses and assign them to students, including one address shared by two
   students.
4. Prepare a message for one student, then for selected students and for the whole class: check To versus Bcc, the
   warning for students without an address, that group messages contain no individual grades, and that you can edit the
   text.
5. Open the mail client from the preview on the device: check that recipients, subject, Polish characters and line
   breaks arrive correctly in your mail app, and that a long message is warned about. Confirm the app never claims the
   message was sent and lists it only as prepared.
6. Go offline and confirm everything except opening the mail client still works; export and import a backup and check
   that the Stage 3 data is restored.

Not yet performed: all of the above on physical devices.

## Stage 2 manual acceptance on devices

Use the installed app and record device, browser, build identifiers and observations.

1. Add subjects to a class, then build a timetable with different lessons on different weekdays; try an overlapping
   lesson and confirm it is rejected.
2. Open "Lekcje" from a class, select a subject and start two lessons for it on the same day. Start one for a different
   subject. Check each start time, edit a topic and reopen an earlier lesson from the subject history.
3. Cycle one student's attendance through the four states and check that marks remain independent. Check the day summary
   and confirm that a newly enrolled student only appears in lessons started after enrollment.
4. Add grades (with and without + or −, with and without a lesson), edit and delete one; check the gradebook, the
   student's grades by subject and the daily grades grouped by subject.
5. Add a remark and praise to a student; check the counts, edit and delete entries.
6. Browse earlier and later days and the date field; fully close the app, enable airplane mode, relaunch: all entries
   remain. Export a backup, import it elsewhere, and check that diary data is restored.
7. Check touch targets and readability in portrait and landscape.

Not yet performed: all of the above on physical devices.

## Stage 1 manual acceptance on devices

Use the Stage 0 setup (installed app, two deployed builds) and record device, browser, build identifiers and
observations.

1. First launch on an empty install: the start screen shows no classes and no PIN prompt.
2. Create a class, add students (check the register-number conflict message) and subjects; fully close the app, enable
   airplane mode, relaunch: everything is still there.
3. In Settings set a user PIN: after relaunch the unlock screen appears, a wrong PIN is rejected, the right one opens
   the app. Set a parent PIN: Settings ask for it.
4. Save a backup file, then (on a second device or after clearing site data) load it and confirm that classes, students,
   subjects and PINs are restored; try an invalid file and confirm that nothing changes.
5. With data entered, deploy a later build and launch the app: it updates without confirmation and all records remain.
6. Type into a form without saving, wait for a later build: nothing is lost and the update applies only after saving or
   leaving the field empty.

### Stage 1 acceptance record

Accepted by the owner on 2026-11-29 on a physical device: the owner reported that the checks above worked. Device,
browser and build identifiers were not recorded.

## Stage 0 manual acceptance on devices

The Stage 0 checklist below refers to the temporary probe and diagnostic screen that Stage 1 replaced with the real
database; classes and the unsaved-form scenarios now serve the same purpose.

Targets: Android tablet and phone (Chrome), iOS phone (Chrome; installed via "Add to Home Screen"). Build identifiers
appear on the start screen. Record device, OS, browser, both build identifiers and what was actually observed.

1. Open the deployed URL, note the build identifier A, install the app, and launch it from the home screen.
2. Save a probe entry and confirm the status shows offline readiness and the persistent storage result.
3. Enable airplane mode, fully close and relaunch the app: the shell loads and the probe entry is still listed.
4. Go online; after a second build B is deployed, launch the app and observe whether it switches to B without
   reinstalling or confirmation; confirm the probe entry survived and shows the build it was saved under.
5. Type into the unsaved note, wait for B to be deployed, switch away from the app and back (and, where possible, keep a
   second window open): the note must not be lost, the status must show a deferred update, and B must appear only after
   saving or discarding.
6. Check that deep links with `#/diagnostyka` work after reload, offline.
7. Check touch targets, readability, portrait and landscape.

### Stage 0 acceptance record

Accepted by the owner on 2026-11-29 on a physical device: the owner reported that installation, offline launch, update
to a later build and the checks above worked without problems. Device, browser and build identifiers were not recorded
(first build tagged `v0.1.0`), and the iOS phone result and the unsaved-edit scenarios were not reported separately.
