# Implementation plan

Deliver in stages, each ending in a working deployed build for tablet testing. Use feature branches and PRs. Do not
begin Stage 1 before Stage 0 is accepted on the actual device.

## Stage 0 — Project Bootstrap

Create public GitHub repository, devcontainer, pnpm lockfile, React/Vite/TypeScript/shadcn/Tailwind skeleton,
lint/format/test scripts, CI and Pages deployment. Configure manifest, original icons, service worker, offline shell,
automatic safe updates and visible git-describe identifier. Add temporary IndexedDB write/read probe and a way to
exercise unsaved state. Publish at least two distinguishable builds.

Acceptance: local build succeeds; PR checks pass; main deploys automatically; install on tablet; launch offline; detect
and activate later build without reinstall or confirmation; no interruption of active edits; persisted probe survives
update; displayed identifier matches deployed build. Record device/browser, build IDs and actual observations. Verify
Pages routing and asset paths. Remove temporary probe before production data use.

## Stage 1 — Foundation

Implement database schema, repositories, migrations, navigation, PINs, settings, school sessions/years, classes,
students, enrollment and subjects. Establish backup/export/import and migration foundations early to protect real play
data; final polish in Stage 5. Add development-only fixtures. Acceptance: empty first launch, create and reopen
classes/students offline, PIN gates work, backup round-trip, upgrade preserves records.

## Stage 2 — School Diary

Timetables, on-demand subject lessons, topics, attendance, grades, remarks/praise, student detail and daily history.
Acceptance: start multiple lessons for the same subject, correct attendance, browse subject history and see consistent
student and class views.

## Stage 3 — School Organization

Calendar, homework, completion, assessments, parent contacts and mailto preparation. Acceptance: create events and
assignments offline, see assessments in calendar, prepare individual/group messages with correct recipients; no false
sent status.

## Stage 4 — School Year Completion

Final grades, conduct, points, promotion/repetition, year transition, certificates and trip cards. Acceptance: manually
complete a year, preserve old records, carry selected students/subjects/timetable forward, generate printable PDFs with
required blank fields.

## Stage 5 — Finalization

The current implementation covers student and subject archives, confirmed class deletion, the full reset, and the class,
subject, appearance and unlock refinements. See the [refinement checklist](testing.md#refinement-checks-on-devices).

Complete student and class data resets, the new play session workflow, backup reminders and outstanding physical-device
acceptance. Release 1.0 after the agreed requirements are verified and tablet usability is reviewed with the child.

Stage ordering of backup foundations and archive support is a proposed dependency adjustment, not a scope change. Tags
and exact milestone numbers remain owner decisions; build identification always uses git describe.
