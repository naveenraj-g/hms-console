# hms-console tasks. Install `just` (https://github.com/casey/just). List them with: just
# Recipes run with sh; on Windows use Git Bash (the same as the other repos).

# Reads the build-time settings (production NEXT_PUBLIC_* values and the Server Actions key) from .env.build when it exists.
set dotenv-filename := ".env.build"
set dotenv-required := false

IMAGE    := "ghcr.io/naveenraj-g/hms-console"
TAG      := "latest"
COMPOSE  := "compose.prod.yml"
# The CPU type of the VPS. Change to linux/arm64 for an ARM server.
PLATFORM := "linux/amd64"

default:
    @just --list

# ── Development ───────────────────────────────────────────────────────────────

dev:
    pnpm dev

# Typecheck, lint and message check (what to run before a commit)
check:
    pnpm exec tsc --noEmit
    pnpm lint
    pnpm i18n:check

# Production build, locally
build:
    pnpm build

# Check the settings in .env (never prints values)
env-check:
    pnpm env:check

# ── VPS / Production ──────────────────────────────────────────────────────────
# Flow: `just vps-release` on your machine (build + push), then `just vps-redeploy` on the server.

# Authenticate with ghcr.io (once per machine; needs GITHUB_TOKEN with write:packages, or read:packages on the server)
# export GITHUB_TOKEN=<your PAT>
vps-login:
    echo $GITHUB_TOKEN | docker login ghcr.io -u naveenraj-g --password-stdin

# Fails early when .env.build is missing or wrong (the image would be built with the wrong address)
vps-check:
    @test -f .env.build || (echo "Missing .env.build: copy .env.build.example to .env.build and fill in the PRODUCTION values." && exit 1)
    node --env-file=.env.build scripts/check-env.mjs --build
    @test -n "$NEXT_SERVER_ACTIONS_ENCRYPTION_KEY" || (echo "NEXT_SERVER_ACTIONS_ENCRYPTION_KEY is empty in .env.build (openssl rand -base64 32, keep it)." && exit 1)

# Build the production image locally. It is tagged latest and with the git commit, so an older one can be redeployed.
vps-build: vps-check
    docker build --platform {{PLATFORM}}       -t {{IMAGE}}:{{TAG}} -t {{IMAGE}}:$(git rev-parse --short HEAD)       --build-arg NEXT_PUBLIC_APP_URL="$NEXT_PUBLIC_APP_URL"       --build-arg NEXT_PUBLIC_BETTER_AUTH_CLIENT_ID="$NEXT_PUBLIC_BETTER_AUTH_CLIENT_ID"       --build-arg NEXT_PUBLIC_BETTER_AUTH_PROVIDER_ID="${NEXT_PUBLIC_BETTER_AUTH_PROVIDER_ID:-iam}"       --secret id=actions_key,env=NEXT_SERVER_ACTIONS_ENCRYPTION_KEY       .

# Push the locally-built image (both tags) to ghcr.io
vps-push:
    docker push --all-tags {{IMAGE}}

# Build + push in one step
vps-release: vps-build vps-push

# On the server: pull the image and start (or update) the app
vps-up:
    docker compose -f {{COMPOSE}} pull
    docker compose -f {{COMPOSE}} up -d

# On the server: after a new push, pull and restart
vps-redeploy:
    docker compose -f {{COMPOSE}} pull hms-console
    docker compose -f {{COMPOSE}} up -d --no-deps hms-console

# On the server: run an older image, for example `just vps-rollback abc1234` (a git commit from `docker images`)
vps-rollback SHA:
    TAG={{SHA}} docker compose -f {{COMPOSE}} up -d --no-deps hms-console

vps-down:
    docker compose -f {{COMPOSE}} down

vps-status:
    docker compose -f {{COMPOSE}} ps

vps-logs:
    docker compose -f {{COMPOSE}} logs -f hms-console

# Build and run the image on THIS machine, to try it before pushing (needs .env for the runtime settings)
vps-try: vps-build
    docker run --rm -p 4001:4001 --env-file .env {{IMAGE}}:{{TAG}}
