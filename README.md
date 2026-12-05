# hms-console

Hospital management console (Next.js, FHIR R4 through the fhir-gql gateway, IAM sign-in). Developer notes and conventions are in
`CLAUDE.md`.

## Run locally

```bash
cp .env.example .env     # fill it in
pnpm install
pnpm dev                 # http://localhost:4001
pnpm lint && pnpm i18n:check && pnpm build
```

## Deploy

Vercel and VPS (Docker) are both supported: see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Check your settings with `pnpm env:check`.
