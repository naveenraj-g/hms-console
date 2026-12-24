<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project rules: read `CLAUDE.md` first

This is the hms-console app (Next.js, FHIR through a GraphQL gateway). Every project rule is in `CLAUDE.md`, next to this file. It is not only for Claude Code: any agent should read it before writing code. It covers:

- **Structure:** module-first folders (feature modules never import each other, `shared` never imports a feature, client code never imports server code) and the clean-architecture layers for FHIR data (service port, use cases, GraphQL service, controllers, actions, DI container).
- **Conventions:** error codes and `AppError`, server actions and forms, logging, the shared data table, dates only through `useDateTime()` / `getDateTime()`, theming tokens, and next-intl (no hardcoded strings: en, hi, ta, then `pnpm i18n:check`).
- **Checks before you finish:** `pnpm lint`, `npx tsc --noEmit`, and `pnpm i18n:check` after any message change.
- **Git:** never add a `Co-Authored-By` line or any AI attribution to commits or pull requests. Commit only when asked.

Skills for this project are in `.agents/skills` (mirrored in `.claude/skills`): use `frontend-design` for any new UI.
