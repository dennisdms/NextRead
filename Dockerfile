# syntax=docker/dockerfile:1

# Multi-stage build producing a slim Node runtime image from Next's standalone
# output. The app is built *inside* Linux so the traced better-sqlite3 native
# binary matches the runtime platform.

# Debian 13 (trixie) ships GLIBC 2.41; better-sqlite3's prebuilt binary needs
# >= 2.38, so the older bookworm-slim image cannot load it.
ARG NODE_VERSION=26-trixie-slim

# --- deps: install dependencies (with build tools for the native SQLite module).
FROM node:${NODE_VERSION} AS deps
WORKDIR /app
# python3/make/g++ let better-sqlite3 compile if no prebuilt binary is available.
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
# Pin pnpm to the version that produced the committed lockfile. Installed via npm:
# corepack is absent from the node:26 images.
RUN npm i -g pnpm@12.26.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# Image-only: waive pnpm's release-age gate — this installs the exact, already
# accepted frozen lockfile, where the gate only breaks recently-pinned deps.
RUN printf '\nminimumReleaseAge: 0\n' >> pnpm-workspace.yaml
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
  pnpm install --frozen-lockfile

# --- build: compile the Next app into .next/standalone.
FROM node:${NODE_VERSION} AS build
WORKDIR /app
RUN npm i -g pnpm@12.26.0
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# db/index.ts opens the DB at import time, and Next's build imports every route
# module. :memory: keeps that hermetic instead of creating a file in the image.
ENV DATABASE_PATH=:memory:
RUN pnpm build

# --- runner: minimal image with only what the server needs at runtime.
FROM node:${NODE_VERSION} AS runner
WORKDIR /app
ENV NODE_ENV=production \
  PORT=3000 \
  HOSTNAME=0.0.0.0 \
  # SQLite file lives on a mounted volume so data survives container restarts.
  DATABASE_PATH=/data/nextread.db

# The standalone server, its static assets, the migrations folder, which the
# server applies at startup (instrumentation.ts), and the user-management script.
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/db/migrations ./db/migrations
COPY --from=build /app/scripts ./scripts
# pnpm's standalone output keeps better-sqlite3 only under .pnpm; give the
# script a name it can import.
RUN cd node_modules && ln -s .pnpm/better-sqlite3@*/node_modules/better-sqlite3 better-sqlite3

# Run as the unprivileged `node` user and give it the data volume.
RUN mkdir -p /data && chown -R node:node /data /app
USER node
VOLUME ["/data"]
EXPOSE 3000

CMD ["node", "server.js"]
