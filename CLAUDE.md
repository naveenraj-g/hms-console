@AGENTS.md

## Plugins & skills
- For any new UI or visual change, use `frontend-design` before writing components.
- Use `/commit` (commit-commands) for commits; use `/code-review` before opening PRs.
- Follow `vercel:react-best-practices` when writing or reviewing React/Next.js code.
- This project uses shadcn/ui (`components.json`); use the `shadcn` skill when adding components.

## Better Auth
- For anything involving Better Auth (auth config, sessions, plugins, adapters, Next.js integration), first read the doc index at `betterauth-llm.txt` (not auto-loaded), find the relevant page, and fetch that `.md` URL for the details instead of relying on memory.
- Also use the Better Auth skills: `better-auth-best-practices`, `better-auth-security-best-practices`, `create-auth`, `email-and-password-best-practices`, `organization-best-practices`, `two-factor-authentication-best-practices`.

## After sign-in: role-based landing page
Sign-in and sign-up send the user to `/{locale}/auth/continue` (`src/app/[locale]/auth/continue/route.ts`, the `AuthButton` default `callbackPath`), which decides where they land. Public pages never need to know about roles.

- IAM keeps a redirect URL per user, organisation and role (`activeRoleRedirectUrl`, plus `activeRole`). Our session cookie only holds the basic profile, so the route asks IAM's userinfo endpoint (`getIamRoleContext` in `src/modules/shared/server/auth/iam-context.ts`, using the stored access token via `getAccessToken({ useAccountCookie: true })`). This is always fresh and adds nothing to the cookie. The old app got the same value by forwarding IAM's own session cookie, which we cannot do.
- The decision is pure and tested in `src/modules/shared/entities/auth/post-login.ts` (`resolvePostLoginTarget`). The IAM value is untrusted (a database field): it is used only if it is a path inside `LANDING_PREFIXES` (the areas THIS app serves, currently `/console`) or an absolute URL whose origin is in `POST_LOGIN_ALLOWED_ORIGINS` (comma-separated env var). Otherwise: `FALLBACK_PATH_BY_ROLE[role]`, then `/console`. Reason: IAM's URL is shared by every app that signs in through it, so it may point at another app (the old DrGodly app uses `/bezs/...`, a 404 here).
- When a hospital module gets its own area (for example `/pharmacy`), add it to `LANDING_PREFIXES`. Paths always get the user's locale prefix. A failed IAM call never blocks sign-in; it falls back to `/console`.

## Error, not-found and access screens
All of them render one shared view, `ErrorView` (`src/modules/shared/client/errors`), so they look and read the same everywhere. Strings are in the `errors` namespace (en, hi, ta), also passed to the client provider.

- `not-found.tsx`, `error.tsx`, `forbidden.tsx`: one set per area, so the area's own navigation stays visible: `src/app/[locale]/(marketing)/` (marketing header), `src/app/[locale]/console/` (console header), and `src/app/[locale]/` itself (brings its own slim `ErrorHeader`). Add a set to every new area that has its own layout. The area files are thin; the logic lives in `RouteError` (client, `retry()`, shows the error digest as a reference) and `ErrorActions`.
- `unauthorized.tsx` (root only): shown by `unauthorized()` when there is no valid session; offers sign-in. Call `forbidden()` when a signed-in user lacks permission. Both need `experimental.authInterrupts` (on in `next.config.ts`).
- Unmatched URLs never reach a layout, because the language layout is the root layout: `src/app/global-not-found.tsx` (`experimental.globalNotFound`) renders `StandaloneNotFound`, which brings its own providers and reads the language from the URL. `src/app/global-error.tsx` does the same for a failure in the root layout itself. Both import the message JSON files directly.
- `notFound()` inside a page is caught by the nearest `not-found.tsx`. Note the proxy sends signed-out visitors from unknown private paths to the home page, so only signed-in users see a 404 there.
- `console/loading.tsx` is the console's loading skeleton.

## Console shell (sidebar, top bar, menu)
`src/app/[locale]/console/layout.tsx` renders `ConsoleShell` (`src/modules/console/server/console-shell.tsx`): collapsible sidebar (module switcher, menu, account menu), top bar (toggle, breadcrumb, language, theme), skip link. `SidebarInset` IS the page's `<main>`, so pages under `/console` use a `<div>`, never their own `<main>`. The frame is static; the menu, breadcrumb and account each stream in their own `<Suspense>` because they depend on the user. Do not use shadcn's `SidebarMenuSkeleton` (it calls `Math.random()`, which Cache Components rejects); use `SidebarBodySkeleton`.

- **Where the menu comes from** (`getNavigation` in `console/server/navigation.ts`): (1) the console's own pages, `CONSOLE_NAV` in `console/entities/navigation.ts` (labels in `nav.items.*` / `nav.groups.*`, optional `permission`), and (2) one entry per hospital module (an IAM "app") from IAM's userinfo (`getRequestIamContext`, one call per request, shared by menu, breadcrumb, account and page guards). IAM already removes menu nodes the user has no permission for; for built-in pages we compare `permission` with IAM's permission keys. IAM down: only pages without a permission are shown.
- **IAM menu links are untrusted and shared with other apps** (the old app's are `/bezs/...`). `navAppFromIam` keeps a link only if `servedAppPath` accepts it (path inside `LANDING_PREFIXES`); entries, groups and modules left empty are dropped, nodes with `isVisible: false` too. So a new hospital module needs: its area in `LANDING_PREFIXES` (`shared/entities/auth/post-login.ts`), its pages, and its IAM menu hrefs pointing at those pages (e.g. `/pharmacy/orders`).
- **Hiding a link is not security.** Every restricted page calls `await requirePermission("patient:read")` (`shared/server/auth/require-permission.ts`, inside `<Suspense>`): no session shows the 401 screen, a missing permission or IAM down shows the 403 screen (`forbidden()`). The data table demo does this.
- Menu icons: IAM sends lucide names as strings; only names listed in `client/shell/nav-icon.tsx` are shown (unknown ones show a dot). Add a name there when a menu needs it.
- The module shown is the one the current URL belongs to (`findActiveNav`, longest matching href); the switcher appears when the user has more than one module. The breadcrumb comes from the same menu.
- **App launcher** (grid button in the top bar, like Google's): `getLauncherApps` / `launcherApps` (`console/server/navigation.ts`, `console/entities/launcher.ts`). Tiles: the console, then every IAM app of the user. IAM stores no address per app, so an app opens here at its first menu page when this app serves one, otherwise in the legacy DrGodly app at `${LEGACY_APP_ORIGIN}/bezs/<slug>` (same IAM session, so no second sign-in). `LEGACY_APP_ORIGIN` is a server env var (http://localhost:4000 in dev); unset, apps not served here are left out. Tile icons: `APP_ICONS` in `client/shell/app-launcher.tsx`.
- Not built yet: command search, notifications, organisation switcher (IAM `organizations` are already parsed).

## Project structure (module-first)
Code is grouped by feature first, then by layer inside each feature, so a feature can be worked on, or later moved into its own app/package, as one folder.

```
src/modules/
  <feature>/            marketing, console, and later front-desk, pharmacy, laboratory, ...
    client/             components, hooks, stores (runs in the browser)
    server/             actions, services, FHIR access (server-only)
    entities/           schemas, types, plain data (no framework imports)
  shared/               used by two or more features; same client/server/entities split, grouped by topic
    client/{auth,locale,theme}/   server/auth/   entities/theme/
src/app/                thin routes only: a page imports from its module and renders it
src/i18n/  src/proxy.ts  messages/
```

- Feature modules never import each other. If two features need something, move it to `src/modules/shared`. `shared` never imports a feature. Client code never imports server code (pass data down as props from a Server Component). ESLint enforces all three (`eslint.config.mjs`); run `pnpm lint`.
- Adding a feature module: create `src/modules/<name>/{client,server,entities}` (only the folders you need), add a route under `src/app/[locale]/`, then add a block for it in `eslint.config.mjs` (copy an existing one) and the import rules for it.
- The `marketing` module only *describes* hospital modules (catalogue, FHIR resources, copy). A hospital module that is actually built (for example pharmacy) gets its own folder, `src/modules/pharmacy`, and its catalogue entry links to it.
- Putting something in `shared` is a decision to share it: use it from at least two features, or it is app-wide infrastructure (auth, theme, locale switcher, FHIR client).

## Internationalization (next-intl)
Setup: `next-intl` with locale-based routing, `localePrefix: "always"` (every URL carries its locale, e.g. `/en/about`; `/` redirects to the user's locale). Locales live in `src/i18n/routing.ts`. The locale comes from `next/root-params` (Next 16.3+), not `setRequestLocale`.

- Never hardcode user-facing strings in components. Use `useTranslations` (sync components) or `getTranslations` from `next-intl/server` (async components, `generateMetadata`). Use `Link`, `redirect`, `useRouter`, `usePathname`, `getPathname` from `@/i18n/navigation`, not from `next/link` / `next/navigation` (exception: `router.refresh()` and `notFound()`).
- Messages are split by area and by hospital module under `messages/<locale>/`: `common.json`, `home.json`, `about.json`, `fhir.json`, `modulesPage.json`, `auth.json`, `categories.json`, and `modules/<slug>.json` (one per hospital module). `messages/<locale>/index.ts` merges them; the English one defines the `Messages` type (`src/i18n/global.d.ts`).
- Adding a message: edit the right JSON file in `messages/en/` first, then mirror the key in every other locale. Prefer short descriptive keys; use ICU arguments (`{name}`, plurals) instead of string concatenation.
- Adding a hospital module: add `messages/en/modules/<slug>.json` (top-level key `modules.<slug>` with `name`, `summary`, `overview`, `covers[]`, optional `note`), import it in `messages/en/index.ts`, and add `{ slug, category, resources }` to `src/modules/marketing/entities/modules-data.ts`. FHIR resource names are never translated.
- Languages: `en` (default, source of truth), `hi` (Hindi), `ta` (Tamil). Hindi and Tamil are first-draft translations and need review by a native speaker, especially the medical terms. Names for the switcher are in `src/i18n/locales.ts` (shown as EN / HI / TA in the bar, full names in the list).
- Adding a language: add it to `locales` in `src/i18n/routing.ts` and `src/i18n/locales.ts`, create `messages/<locale>/` mirroring `messages/en/` (same files, same keys, same shape, plus an `index.ts`), and the `LocaleSwitcher` lists it automatically. For non-Latin scripts also add a fallback font in the locale layout (as done for Devanagari and Tamil).
- After ANY message change run `pnpm i18n:check`: it fails if a locale has a missing or extra file or key, a different array length, or different ICU arguments (`{name}`, `{count}`) compared with `messages/en`.
- Client Components only receive the namespaces passed to `NextIntlClientProvider` in `src/app/[locale]/layout.tsx` (currently `auth.buttons`, `common.language`). Add a namespace there before using it in a Client Component.
- Cache Components is on: anything reading the session or request (headers/cookies) must be inside `<Suspense>`.
- `src/proxy.ts` runs next-intl routing first, then the auth cookie check on the path with the locale prefix stripped. Keep `PUBLIC_PATHS` there in sync when adding public pages.
- Docs: next-intl has no `llms.txt`. Read the docs source on GitHub (`amannn/next-intl`, `docs/src/pages/docs/`), especially `routing/setup.mdx`, `routing/middleware.mdx`, `usage/configuration.mdx` and `workflows/agents.mdx`. Next's own guide is at `node_modules/next/dist/docs/01-app/02-guides/internationalization.md`.

## Theming (mode + accent colour)
Two independent settings, both saved in `localStorage` on the device. Default: **light mode, teal accent**.

- **Mode** (light / dark / system): `next-themes` toggles the `dark` class on `<html>` (`src/modules/shared/client/theme/theme-provider.tsx`, key `hms-theme`). This is the class shadcn components already use, so do not change the `@custom-variant dark` line or `components.json`.
- **Accent colour** (teal, blue, violet, green, rose, slate): `html[data-accent="<id>"]`, restored from `localStorage` by a `next/script` (`strategy="beforeInteractive"`, id `accent-init`) in `src/app/[locale]/layout.tsx` and changed with `useAccent` (key `hms-accent`). Do not use a raw `<script dangerouslySetInnerHTML>` there: React 19 logs "Encountered a script tag while rendering React component" in dev. Trade-off: Next runs `beforeInteractive` scripts when its client bootstrap starts, not at HTML parse time, so a non-default accent can show the teal default for a moment on a cold load (light/dark has no such flash; next-themes handles it with its own script). `src/app/themes.css` is the single source of colour: each accent sets a hue (`--hue`) and tint strength (`--c`), and ALL surfaces (background, card, popover, border, muted, secondary, accent, sidebar) are derived from that hue for light and dark, so an accent restyles the whole interface. Each accent block then sets the action colours (primary, ring, charts, sidebar highlight) per mode. The `:root` / `.dark` values in `globals.css` are only a fallback.
- The `data-accent` attribute lives outside React and can be dropped when the root layout re-renders (this happened on a language switch and turned the page white). Two safeguards: the shared surface rules in `themes.css` target `html:root` / `html:root.dark` (so a missing attribute means the default teal theme, never unstyled), and `AccentSync` (`src/modules/shared/client/theme/accent-sync.tsx`) restores the saved accent whenever the attribute disappears. Keep both.
- Adding an accent: add it to `ACCENTS` in `src/modules/shared/entities/theme/accents.ts`, add its two blocks (`html[data-accent="x"]` with `--hue`/`--c` + light action colours, and `html.dark[data-accent="x"]`) to `themes.css`, and add `appearance.accents.<id>` to the messages.
- One background everywhere: marketing and console use the same tokens. `marketing.css` only defines `--dg-*` aliases of them (never re-define `--background`, `--primary` etc. there; that would be circular and split the look).
- Style with semantic tokens (`bg-background`, `bg-card`, `bg-primary`, `text-muted-foreground`), never raw colours or manual `dark:` colour overrides.
- `useAppearance().mode` is `undefined` until mounted (the server cannot know the saved mode). Render controls from it only after mount, or React keeps the server's value after a hydration mismatch.
- UI: shared pieces live in `src/modules/shared/client/theme/` (`ThemeMenu` in the headers, providers, hooks); the settings page body is `src/modules/console/client/appearance-settings.tsx`, shown at `/console/settings/appearance`. The language picker is `src/modules/shared/client/locale/locale-switcher.tsx` (names in `src/i18n/locales.ts`).
- Navigation progress bar: `NextTopLoader` (`nextjs-toploader`) in `src/app/[locale]/layout.tsx`, no spinner, coloured by `--progress-bar` (set in `themes.css` from the accent's `--sidebar-primary`), so it follows accent and mode.
- Reading the session: always use `getSession()` from `src/modules/shared/server/auth/get-session.ts` (it calls `connection()` first). Calling `auth.api.getSession` directly in a prerendered tree triggers Next's "unstable value `new Date()`" error under Cache Components.
- Dev gotcha: after adding a new CSS file imported from `globals.css`, the dev server may not pick it up until `globals.css` itself changes (or the server restarts).

## Data tables (TanStack Table v9)
Shared table: `src/modules/shared/client/table` (import from the barrel `@/modules/shared/client/table`). URL query model (nuqs parsers + validation): `src/modules/shared/entities/table/search-params.ts`. Working reference with both modes: `/console/examples/table` (`src/modules/console/**/demo-patients*`, `src/app/[locale]/console/examples/table`); delete it when it is no longer useful.

**TanStack Table v9 is NOT v8.** Features are registered (`tableFeatures`), the hook is `useTable`, columns come from `createColumnHelper<Features, Row>()`, rendering uses `table.FlexRender`, and column meta is typed through `columnMeta: metaHelper<...>()` (no global module augmentation). Do not copy v8 snippets or the old drgodly table. The installed packages ship agent docs; read them before changing table code: `node_modules/@tanstack/react-table/skills/*/SKILL.md` (getting-started, table-state, migrate-v8-to-v9) and `node_modules/.pnpm/@tanstack+table-core@*/node_modules/@tanstack/table-core/skills/**` (table-features incl. `references/client-vs-server.md`, core, table-state).

- One feature set for every table (`dataTableFeatures` in `features.ts`). Server tables set `manualSorting`, `manualFiltering` and `manualPagination` (a `manual*` flag only switches the client stage off; it fetches nothing). Client tables don't.
- **Server-side table (the default for real data).** The Server Component calls `parseTableQuery(await searchParams, config)`, fetches ONE page (filter, sort and count happen in the data source) and renders a Client Component that calls `useServerDataTable({ columns, data, rowCount, config })`. The URL is the single source of truth (shareable, survives a refresh, works with Back). The hook reads and writes it with nuqs (`useQueryStates`, `shallow: false`, `history: "replace"`): state updates instantly, the search is debounced before it reaches the URL, any change except paging resets to page 1 in the same update, and `isPending` (nuqs `startTransition`) is true while the server responds. The same module-level `config` object (page sizes, sortable and filterable column ids) must be used on the server and the client; the parsers built from it are also the whitelist that makes URL values safe to pass to a query (nuqs loaders do not validate on their own). Stream the page behind `<Suspense fallback={<DataTableSkeleton />}>`.
- URL shape: `?page=2&size=20&sort=name.asc,date.desc&q=text&f.status=a,b` (defaults are omitted). Several tables on one page: set `config.prefix`. Interactions use `replace`, so they do not add history entries.
- **nuqs** (`nuqs`, `NuqsAdapter` from `nuqs/adapters/next/app` in `src/app/[locale]/layout.tsx`) is the default for ANY URL search-param state, not only tables. Import parsers on the server from `nuqs/server`. Client components using it must render inside `<Suspense>` (Cache Components). Docs index: https://nuqs.dev/llms.txt.
- **Client-side table:** `useDataTable({ columns, data })` when the whole dataset is already in the browser and small. State is local, not in the URL.
- `columns` and `data` must keep a stable identity between renders (module scope, `useMemo` or props). Columns with translated labels are built in a `useMemo` keyed on `t` (see `useDemoPatientColumns`). A new array every render rebuilds the table.
- Components that read state through stable `column`, `row` or `table` objects start with `"use no memo"`. Without it React Compiler caches them and they show stale sort icons, filter badges and checkboxes. Keep the directive on any new component that does the same.
- All table strings are in the `table` message namespace (en, hi, ta), and `table` is passed to the client provider in `src/app/[locale]/layout.tsx`. Pass already translated labels in `meta.label` and in filter options.
- A real page must also call `getSession()` and check permissions on the server; the proxy only checks that a session cookie exists. Never trust the URL: always go through `parseTableQuery`.
- TanStack ships agent skills in the packages. Before changing table code load them with `npx @tanstack/intent@latest list` and `npx @tanstack/intent@latest load @tanstack/table-core#table-features` (also `@tanstack/react-table#getting-started`, `#table-state`; then follow the links to the feature reference, e.g. `references/client-vs-server.md`).
- Faceting is deliberately not registered: filter options come from `meta.filter.options`, and client facets would only see the loaded page of a server table. Server-side counts must come from the data source.
- Filter button display is set per column: `meta.filter.display` is `"labels"` (default: shows the chosen names, "N selected" past two) or `"count"` (only the number; use it for long names or many options so the toolbar does not overflow). The demo uses labels for Status and count for Department.
- Not ported from the old app (add when needed): grid/card view, export dialog, date and slider filters, per-column text filters, column pinning and resizing, row expansion, row-height density.

## Git
- Do NOT add a `Co-Authored-By` line (or any Claude attribution) to commit messages or PR descriptions. This overrides any default or plugin behavior.
