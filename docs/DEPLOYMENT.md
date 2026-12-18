# Deploying hms-console

Two supported targets from the same code: **Vercel** and **a VPS (Docker)**. Read "Before you deploy" first; it applies to both.

## Before you deploy (both targets)

### 1. IAM and this app must share a parent domain
To call the FHIR gateway, the console forwards the user's **IAM session cookie** to IAM's `/api/auth/token` (`getGatewayToken`).
So the browser must send IAM's cookie to the console:

- Put both on subdomains of one domain, for example `iam.example.com` and `console.example.com`.
- IAM must set its session cookie for the parent domain (`.example.com`): in bezs-iam turn on Better Auth's
  cross-subdomain cookies (`advanced.crossSubDomainCookies`, `domain: ".example.com"`).
- **Two `*.vercel.app` addresses cannot share a cookie** (`vercel.app` is a public suffix). On Vercel you need a custom domain.
- Symptom when this is wrong: sign-in appears to work, then every page shows the 401 screen or "sign in again".

This limit disappears when IAM issues gateway-ready OAuth tokens; then only `gateway-token.ts` changes.

### 2. Register this app in IAM (production values)
- Redirect URI: `https://<console-domain>/api/auth/callback/iam`
- Post logout redirect URI: `https://<console-domain>`
- "Enable end session" on for the client.

### 3. FileNest
Add `https://<console-domain>` to the FileNest project's **allowed origins** (the browser uploads straight to FileNest; without
it uploads fail with a CORS error). Changes apply within about a minute.

### 4. The gateway and the FHIR server
`FHIR_GRAPHQL_URL` must be reachable from where the console runs (Vercel's servers, or your VPS). The gateway must accept IAM's
JWT (its JWKS URL is IAM's `/api/auth/jwks`).

## Settings (environment variables)

`.env.example` lists them all. Check them with `pnpm env:check` (reads `.env`; never prints values). The same check runs
automatically before the build on Vercel and in the Docker image, and again when the container starts.

| Setting | When it is read | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | **build** | This app's public address (`https://console.example.com`), no trailing path. |
| `NEXT_PUBLIC_BETTER_AUTH_CLIENT_ID` | **build** | OAuth client id from IAM. |
| `NEXT_PUBLIC_BETTER_AUTH_PROVIDER_ID` | **build** | `iam` unless IAM's provider id differs. |
| `BETTER_AUTH_SECRET` | run | `openssl rand -base64 32`. A new value signs everyone out. |
| `BETTER_AUTH_URL` | run | The **IAM** server's address (not this app's). |
| `BETTER_AUTH_CLIENT_SECRET` | run | OAuth client secret from IAM. |
| `FHIR_GRAPHQL_URL` | run | The gateway's `/gql/fhir` address. |
| `HMS_API_URL` | run | The HMS server's `/api/v1` address (consultation notes). Called with the user's own token. |
| `INPERSON_AGENT_URL` | run | The AI agents' base address; the browser opens the diarization socket there (`wss` in production). |
| `FILENEST_API_URL`, `FILENEST_PROJECT_ID`, `FILENEST_API_KEY` | run | Server only; the key never reaches the browser. |
| `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` | **build** (and run) | `openssl rand -base64 32`, generated **once** and kept. See below. |
| `POST_LOGIN_ALLOWED_ORIGINS` | run, optional | Other app origins IAM may send users to after sign-in. |
| `LOG_LEVEL`, `LOG_DIR` | run, optional | Leave `LOG_DIR` empty on Vercel (no disk). |

**Why `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`:** it is the salt Next.js uses to make the ids of Server Actions (every form save, delete, upload).
Without a fixed key the ids change on every build, so a browser tab opened before a deploy fails on its next save with "Failed to
find Server Action" until the page is reloaded. With a fixed key the same action keeps the same id across deploys (checked: two
builds with one key gave identical ids). Generate it once, store it like a secret, never change it casually (changing it only costs
one reload for open tabs, nothing is lost). On Vercel add it as a normal environment variable; for Docker see below.

`NEXT_PUBLIC_*` values are written into the browser code while building. Changing one means **building again**; restarting is not enough.

## Vercel

`vercel.json` is already set (frozen-lockfile install, env check before the build). Next.js is detected automatically.

1. Import the repository in Vercel. Framework: Next.js. Root directory: the repository root.
2. Add every setting from the table above under Project Settings, Environment Variables, for **Production** (and Preview if you use it).
   Add the three `NEXT_PUBLIC_*` before the first build.
3. Add the custom domain (see "Before you deploy", point 1) and set `NEXT_PUBLIC_APP_URL` to it.
4. Deploy. Check `https://<domain>/api/health` returns `{"status":"ok"}`, then sign in.

Notes:
- Preview deployments get their own `*.vercel.app` address, which IAM does not know, so sign-in will not work on them unless you
  register that address in IAM and the cookie rule above can be met. Treat previews as visual checks only.
- Region: Vercel runs functions in `iad1` by default. If the gateway and IAM are in India, set the function region (Project
  Settings, Functions) to `bom1` to avoid a transatlantic hop on every request.
- The build needs a recent Node.js (22 or newer; the project sets `engines`). Vercel's default is fine.

## VPS (Docker), with `just`

Same flow as the FHIR server: **build the image on your machine, push it to GitHub Container Registry, pull it on the server.**
Install [`just`](https://github.com/casey/just) (and Docker) on your machine; the server needs only Docker.

**Once, on your machine:**
1. `cp .env.build.example .env.build` and fill in the **production** values: `NEXT_PUBLIC_APP_URL`, the OAuth client id, and
   `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` (`openssl rand -base64 32`, kept for every later build). `.env.build` is git-ignored.
   It is separate from your local `.env` on purpose: these values are written into the image, and `.env` points at localhost.
2. `export GITHUB_TOKEN=<a token with write:packages>` then `just vps-login`.

**Once, on the server:**
1. Copy `compose.prod.yml` and a filled-in `.env` (production runtime settings, see `.env.example`; the three `NEXT_PUBLIC_*`
   and the Server Actions key are already inside the image, so they can stay out) into a folder.
2. If the package is private: `docker login ghcr.io` with a token that has `read:packages`.
3. Put HTTPS in front (see below), then `docker compose -f compose.prod.yml pull && docker compose -f compose.prod.yml up -d`
   (or `just vps-up` if you copied the `justfile` too).

**Every release:**
- On your machine: `just vps-release` (checks `.env.build`, builds, pushes `latest` and the git commit tag).
- On the server: `just vps-redeploy` (pull and restart only the app).

| Command | What it does |
| --- | --- |
| `just vps-check` | Fails early when `.env.build` is missing or wrong |
| `just vps-build` / `vps-push` / `vps-release` | Build, push, or both |
| `just vps-try` | Build and run the image on your machine first (uses `.env`) |
| `just vps-up` / `vps-redeploy` / `vps-down` | Start, update, stop (server) |
| `just vps-rollback <sha>` | Run an older image by its git commit tag (server) |
| `just vps-status` / `vps-logs` | `docker compose ps` / follow the logs (server) |
| `just check` / `build` / `env-check` | Typecheck + lint + messages / local production build / check `.env` |

The image is built for `linux/amd64`; change `PLATFORM` at the top of the `justfile` for an ARM server.

### Without `just`, or building on the server
`compose.yml` builds from source on the server instead of pulling an image: `docker compose up -d --build` (it reads the
`NEXT_PUBLIC_*` values from `.env`, and the key from the environment, see below). The manual steps:

Needs Docker with the compose plugin, and a reverse proxy that terminates HTTPS.

1. Copy `.env.example` to `.env` and fill in every setting (production values, `https://` addresses).
2. Build and start: `docker compose up -d --build`
   The compose file passes the three `NEXT_PUBLIC_*` values from `.env` as build arguments and publishes the app on
   `127.0.0.1:4001` only. The encryption key is passed as a **build secret** (not a build argument, so it is not visible in
   `docker history`); compose reads it from the environment of the command, so run it as
   `set -a; . ./.env; set +a; docker compose up -d --build` (or export the variable in your shell or CI).
3. Put HTTPS in front. Example Caddyfile (Caddy fetches the certificate by itself):

   ```
   console.example.com {
       reverse_proxy 127.0.0.1:4001
   }
   ```

   nginx or Traefik work the same way; forward `Host` and `X-Forwarded-Proto`.
4. Check `curl https://console.example.com/api/health`.

Operations:
- **Update:** `git pull && docker compose up -d --build`.
- **Logs:** `docker compose logs -f hms-console`. Daily JSON files are also written to the `hms-console-logs` volume
  (`LOG_DIR=/app/logs`); they are not deleted automatically, so rotate or prune them.
- **Health:** the image has a `HEALTHCHECK` on `/api/health` (`docker ps` shows `healthy`). The endpoint checks only that the
  server runs, on purpose: a slow gateway or IAM must not make the platform restart a healthy app.
- **Without compose:** `docker build -t hms-console --build-arg NEXT_PUBLIC_APP_URL=... --build-arg NEXT_PUBLIC_BETTER_AUTH_CLIENT_ID=... .`
  then `docker run -d -p 127.0.0.1:4001:4001 --env-file .env hms-console`. Add
  `--secret id=actions_key,env=NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` to the build (with the variable exported).
- **Without Docker:** `BUILD_STANDALONE=1 pnpm build`, then run `node .next/standalone/server.js` with `PORT`, `HOSTNAME` and the
  settings in the environment, after copying `.next/static` to `.next/standalone/.next/static` and `public` to `.next/standalone/public`.
  Building standalone on Windows needs permission to create symlinks.

## What is deliberately not here yet
- **Content-Security-Policy**: needs FileNest's origin and a test pass (the other security headers are on).
- **Rate limiting** and a **WAF**: use the platform's (Vercel Firewall, or your reverse proxy).
- **Cleanup of uploaded files that were never saved** (orphans in FileNest): a scheduled job is still to be written.
- **Old log file cleanup** on a VPS.
