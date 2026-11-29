# Librus

An unofficial, Polish-language pretend-school register for children. It is not affiliated with or connected to the real
Librus service.

A local-first installable PWA for tablets, phones and desktop browsers. No backend, accounts or synchronization. Data
stays in the browser's IndexedDB; manual backups are essential.

## Project status

Stage 0 (project bootstrap) is implemented and accepted by the owner; Stage 1 has not started. See
[the implementation plan](docs/implementation-plan.md). The app currently contains only a temporary diagnostic screen
with a storage probe and an unsaved-edit test field. No school functionality exists yet.

Deployed at <https://kubasejdak-org.github.io/librus/>.

## Development workflow

Use Node.js LTS, pnpm and the repository devcontainer. Scripts: `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm test`,
`pnpm test:e2e` (run `pnpm exec playwright install chromium` once). Details: [Testing](docs/testing.md).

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
