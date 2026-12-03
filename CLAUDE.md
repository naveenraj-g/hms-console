@AGENTS.md

## Plugins & skills
- For any new UI or visual change, use `frontend-design` before writing components.
- Use `/commit` (commit-commands) for commits; use `/code-review` before opening PRs.
- Follow `vercel:react-best-practices` when writing or reviewing React/Next.js code.
- This project uses shadcn/ui (`components.json`); use the `shadcn` skill when adding components.

## Better Auth
- For anything involving Better Auth (auth config, sessions, plugins, adapters, Next.js integration), first read the doc index at `betterauth-llm.txt` (not auto-loaded), find the relevant page, and fetch that `.md` URL for the details instead of relying on memory.
- Also use the Better Auth skills: `better-auth-best-practices`, `better-auth-security-best-practices`, `create-auth`, `email-and-password-best-practices`, `organization-best-practices`, `two-factor-authentication-best-practices`.

## Internationalization (next-intl)
Setup: `next-intl` with locale-based routing, `localePrefix: "always"` (every URL carries its locale, e.g. `/en/about`; `/` redirects to the user's locale). Locales live in `src/i18n/routing.ts`. The locale comes from `next/root-params` (Next 16.3+), not `setRequestLocale`.

- Never hardcode user-facing strings in components. Use `useTranslations` (sync components) or `getTranslations` from `next-intl/server` (async components, `generateMetadata`). Use `Link`, `redirect`, `useRouter`, `usePathname`, `getPathname` from `@/i18n/navigation`, not from `next/link` / `next/navigation` (exception: `router.refresh()` and `notFound()`).
- Messages are split by area and by hospital module under `messages/<locale>/`: `common.json`, `home.json`, `about.json`, `fhir.json`, `modulesPage.json`, `auth.json`, `categories.json`, and `modules/<slug>.json` (one per hospital module). `messages/<locale>/index.ts` merges them; the English one defines the `Messages` type (`src/i18n/global.d.ts`).
- Adding a message: edit the right JSON file in `messages/en/` first, then mirror the key in every other locale. Prefer short descriptive keys; use ICU arguments (`{name}`, plurals) instead of string concatenation.
- Adding a hospital module: add `messages/en/modules/<slug>.json` (top-level key `modules.<slug>` with `name`, `summary`, `overview`, `covers[]`, optional `note`), import it in `messages/en/index.ts`, and add `{ slug, category, resources }` to `src/modules/shared/marketing/modules-data.ts`. FHIR resource names are never translated.
- Adding a language: add it to `locales` in `src/i18n/routing.ts`, create `messages/<locale>/` mirroring `messages/en/` (same shape), and the header's `LocaleSwitcher` appears automatically.
- Client Components only receive the namespaces passed to `NextIntlClientProvider` in `src/app/[locale]/layout.tsx` (currently `auth.buttons`, `common.language`). Add a namespace there before using it in a Client Component.
- Cache Components is on: anything reading the session or request (headers/cookies) must be inside `<Suspense>`.
- `src/proxy.ts` runs next-intl routing first, then the auth cookie check on the path with the locale prefix stripped. Keep `PUBLIC_PATHS` there in sync when adding public pages.
- Docs: next-intl has no `llms.txt`. Read the docs source on GitHub (`amannn/next-intl`, `docs/src/pages/docs/`), especially `routing/setup.mdx`, `routing/middleware.mdx`, `usage/configuration.mdx` and `workflows/agents.mdx`. Next's own guide is at `node_modules/next/dist/docs/01-app/02-guides/internationalization.md`.

## Git
- Do NOT add a `Co-Authored-By` line (or any Claude attribution) to commit messages or PR descriptions. This overrides any default or plugin behavior.
