# Librus

An unofficial, Polish-language pretend-school register for children. It is not affiliated with or connected to the real
Librus service.

A local-first installable PWA for tablets, phones and desktop browsers. No backend, accounts or synchronization. Data
stays in the browser's IndexedDB; manual backups are essential.

## Project status

Stages 0 (project bootstrap) and 1 (foundation) are accepted. Stage 2 (school diary) is implemented. Stage 3 (school
organization: calendar, homework, assessments, parent contacts and `mailto` messages) is implemented and awaiting
acceptance on physical devices. Stage 2 provides timetables, lessons, attendance, grades, remarks and praise, student
details and daily history. Stage 1 provides classes, students, subjects, PINs, settings and manual backup/restore.
Diary, organization and year-completion features are not implemented yet. See
[the implementation plan](docs/implementation-plan.md).

Deployed at <https://kubasejdak-org.github.io/librus/>.

## Development workflow

Use Node.js LTS, pnpm and the repository devcontainer. Scripts: `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm test`,
`pnpm dev:phone` (HTTPS dev server on the network, to open the app from a phone on the same Wi-Fi; accept the
self-signed certificate warning), `pnpm test:e2e` (run `pnpm exec playwright install chromium` once). Details:
[Testing](docs/testing.md).

Use short-lived feature/fix branches and pull requests into `main`. CI validates PRs; GitHub Actions deploys main to
GitHub Pages. No develop or release branches. Git tags mark milestones; the build identifier comes from `git describe`
(shown in the app; use `git tag` on `main` to mark milestones, then re-run the CI workflow on `main` to redeploy with
the tag).

## Documentation

- [Requirements](docs/requirements.md)
- [Architecture](docs/architecture.md)
- [Data model](docs/data-model.md)
- [UI design](docs/ui-design.md)
- [Implementation plan](docs/implementation-plan.md)
- [Testing](docs/testing.md)
