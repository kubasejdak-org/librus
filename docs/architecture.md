# Architecture

## Agreed stack

React, TypeScript, Vite, shadcn/ui, Tailwind CSS, React Router, IndexedDB with Dexie.js, vite-plugin-pwa, pdfmake,
Vitest, Playwright, pnpm, Node.js LTS, ESLint, Prettier, devcontainer and GitHub Actions. No additional global state
library initially.

## Boundaries

Feature-based modules own business rules, validation and use cases. React components call feature APIs/hooks rather than
IndexedDB directly. Infrastructure implements persistence, backup, EmailService and PDF generation. Business logic is
independent of React. No mandatory DI container, DDD or full Clean Architecture.

Suggested layout: `src/app`, `src/components`,
`src/features/{auth,school-years,classes,students,subjects,timetable,lessons,attendance,grades,remarks,homework,assessments,calendar,messaging,graduation,settings}`,
`src/infrastructure/{database,backup,email,pdf}`, `src/shared`. Centralize Polish UI strings without adding an i18n
library. Exact layout is flexible.

## Deployment and versioning

Static GitHub Pages deployment from main via Actions; PR checks precede merge. Use
`git describe --tags --always --dirty --abbrev=7` at build time, inject output into Vite and show it in the app. CI
checkout uses full history and tags (`fetch-depth: 0`). Do not maintain a second application version source in
package.json. Tags are milestone markers. Configure Pages base path and routing; hash routing is a proposed simple
solution for static hosting.

## Offline and updates

Precache the app shell and all required local resources. Service worker scope must match the Pages deployment path.
Persist records in IndexedDB, not service worker caches. Detect new deployments automatically and activate/reload at a
safe boundary, preferably a fresh launch, never while an unsaved form is active. Exact lifecycle implementation is a
Stage 0 experiment; do not assume immediate updates or that closing a PWA necessarily terminates all clients. Verify on
the physical tablet. Cache cleanup must not touch IndexedDB.

## Data protection

Dexie schema versions are independent of Git versions. Use transactional migrations; on failure preserve existing data
and show an actionable Polish error. Backups have independent format versions and validated import/migration. Proposed
import behavior: validate before transactional replacement, require parent PIN and explicit confirmation. No silent
reset. Browser storage can be evicted or cleared; request persistent storage where supported and emphasize backups. PINs
do not protect against browser developer tools or local storage access. GitHub Pages hosting does not receive database
contents; external mail client handles delivery. No delivery acknowledgement is available from mailto.

See the [decision record](decisions.md) for destructive transaction boundaries, subject migration and the PIN screen
lifecycle.
