# Librus

An unofficial, Polish-language pretend-school register for children. It is not affiliated with or connected to the real
Librus service.

A local-first installable PWA for tablets, phones and desktop browsers. No backend, accounts or synchronization. Data
stays in the browser's IndexedDB; manual backups are essential.

## Project status

Documentation only. Implementation starts with Stage 0 in [the implementation plan](docs/implementation-plan.md).

## Planned development workflow

Use Node.js LTS, pnpm and the repository devcontainer. Stage 0 must establish the lockfile and scripts `pnpm dev`,
`pnpm build`, `pnpm lint`, `pnpm test`, `pnpm test:e2e`. These commands are planned, not yet implemented.

Use short-lived feature/fix branches and pull requests into `main`. CI validates PRs; GitHub Actions deploys main to
GitHub Pages. No develop or release branches. Git tags mark milestones; the build identifier comes from `git describe`.

## Documentation

- [Requirements](docs/requirements.md)
- [Architecture](docs/architecture.md)
- [Data model](docs/data-model.md)
- [UI design](docs/ui-design.md)
- [Implementation plan](docs/implementation-plan.md)
- [Testing](docs/testing.md)
