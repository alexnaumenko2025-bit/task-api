# syntax=docker/dockerfile:1

FROM node:24-bookworm-slim AS base
WORKDIR /app
ENV NPM_CONFIG_UPDATE_NOTIFIER=false

# All dependencies, owned by the non-root user that runs the tooling.
FROM base AS deps
RUN chown node:node /app
USER node
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM deps AS dev
USER root
# Watch mode needs ps to stop the previous process before restarting.
RUN apt-get update && apt-get install -y --no-install-recommends procps \
  && rm -rf /var/lib/apt/lists/*
# Tools may run under a host UID (see compose.dev.yaml): nest build recreates
# /app/dist and Vitest creates its cache in node_modules.
RUN chmod a+w /app /app/node_modules
USER node
COPY . .
CMD ["npm", "run", "start:dev"]

FROM dev AS build
RUN npm run build

FROM base AS prod-deps
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

# Local key generation and token signing. Never part of the runtime image.
FROM prod-deps AS tooling
COPY scripts ./scripts
# New named volumes take their ownership from these directories.
RUN mkdir -p /keys/private /keys/public && chown node:node /keys/private /keys/public
USER node

# Root owns the files, so the application user cannot modify them.
FROM base AS runtime
ENV NODE_ENV=production
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
