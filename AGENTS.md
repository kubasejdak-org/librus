# Agent instructions

Read the README and relevant documents in `docs/` before making changes. Implement only the requested stage or feature.
Requirements are authoritative; proposed details may evolve. Ask before changing agreed behavior or resolving material
ambiguities.

- Use English for code, comments, documentation, commits and PRs; Polish for all user-facing text and school documents.
- Work on short-lived feature/fix branches targeting main. Do not introduce develop or release branches.
- Keep business logic independent of React; isolate persistence and external services. Avoid speculative abstractions.
- Preserve user data from Stage 1 onward. Never silently reset a database after an error.
- Keep the application offline-capable, accessible, touch-friendly and free of tracking or remote runtime assets. Never
  commit real personal data or secrets.
- Add tests with each feature; run relevant checks and report failures or unverified behavior. Do not claim
  physical-device validation without evidence.
- After each change, rebuild with `pnpm build`, leave the HTTPS development server (`pnpm dev:phone`) running for local
  network testing, and report the full LAN URL and the in-app path to verify the change.
- After each change, review the project documentation and update the affected requirements, decisions, design,
  implementation status and verification notes. Record lasting decisions and their rationale in `docs/decisions.md` and
  user-visible changes in `CHANGELOG.md`. Link to authoritative details and avoid duplicate specifications.
- Stop at the Stage 0 physical-device acceptance gate before implementing Stage 1 unless the owner explicitly approves
  proceeding.
