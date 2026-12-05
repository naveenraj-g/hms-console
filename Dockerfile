# syntax=docker/dockerfile:1
# hms-console: production image for a VPS or any container host (Vercel does not use this file).
#
#   docker build -t hms-console \
#     --build-arg NEXT_PUBLIC_APP_URL=https://console.example.com \
#     --build-arg NEXT_PUBLIC_BETTER_AUTH_CLIENT_ID=<oauth client id> \
#     --secret id=actions_key,env=NEXT_SERVER_ACTIONS_ENCRYPTION_KEY .
#   docker run -d -p 4001:4001 --env-file .env hms-console
#
# NEXT_PUBLIC_* values are written into the browser code while building, so they are build arguments: changing one means
# building again. Everything else (secrets, service addresses) is read when the container starts.
# NEXT_SERVER_ACTIONS_ENCRYPTION_KEY is also needed while building (it is the salt of the Server Action ids, so a fixed key keeps
# them the same on every deploy and an open browser tab still works after a redeploy). It is a build SECRET, not a build argument,
# so it does not end up in `docker history`. Without it the build still works, but action ids change on every build.


FROM node:24-slim AS base
# pnpm comes from the "packageManager" field of package.json.
RUN corepack enable
WORKDIR /app

# 1) Dependencies only, so this layer is reused until the lockfile changes.
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

# 2) Build.
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_BETTER_AUTH_CLIENT_ID
ARG NEXT_PUBLIC_BETTER_AUTH_PROVIDER_ID=iam
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL \
    NEXT_PUBLIC_BETTER_AUTH_CLIENT_ID=$NEXT_PUBLIC_BETTER_AUTH_CLIENT_ID \
    NEXT_PUBLIC_BETTER_AUTH_PROVIDER_ID=$NEXT_PUBLIC_BETTER_AUTH_PROVIDER_ID \
    BUILD_STANDALONE=1 \
    NEXT_TELEMETRY_DISABLED=1
# `public/` may be empty (git does not keep empty folders), so make sure it exists for the copy below.
RUN --mount=type=secret,id=actions_key,env=NEXT_SERVER_ACTIONS_ENCRYPTION_KEY \
    mkdir -p public \
    && node scripts/check-env.mjs --build \
    && pnpm build

# 3) Run: only the self-contained server and static files, as an unprivileged user.
FROM node:24-slim AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=4001 \
    HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/scripts/check-env.mjs ./scripts/check-env.mjs
# Daily log files go here when LOG_DIR=/app/logs is set (mount a volume to keep them).
RUN mkdir -p /app/logs && chown node:node /app/logs
USER node
EXPOSE 4001
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
# Check the settings first so a missing one stops the container with a clear message instead of failing at the first sign-in.
CMD ["sh", "-c", "node scripts/check-env.mjs && exec node server.js"]
