ARG SERVICE=auth

FROM node:26-slim AS manifests

ARG SERVICE

WORKDIR /workspace

COPY package*.json ./
COPY scripts ./scripts
COPY apps/auth/package.json ./apps/auth/package.json
COPY apps/executor/package.json ./apps/executor/package.json
COPY apps/jobs/package.json ./apps/jobs/package.json
COPY apps/products/package.json ./apps/products/package.json
COPY libs/graphql/package.json ./libs/graphql/package.json
COPY libs/grpc/package.json ./libs/grpc/package.json
COPY libs/nestjs/package.json ./libs/nestjs/package.json
COPY libs/prisma/package.json ./libs/prisma/package.json
COPY libs/pulsar/package.json ./libs/pulsar/package.json

RUN node scripts/prune-workspace.mjs ${SERVICE}

FROM node:26-slim AS builder

ARG SERVICE

WORKDIR /workspace

RUN apt-get update && apt-get install -y --no-install-recommends protobuf-compiler \
  && rm -rf /var/lib/apt/lists/*

COPY --from=manifests /workspace/package*.json ./
COPY --from=manifests /workspace/scripts ./scripts
COPY --from=manifests /workspace/apps ./apps
COPY --from=manifests /workspace/libs ./libs

RUN npm ci

COPY nx.json tsconfig*.json jest.config.ts jest.preset.js .oxlintrc.json ./
COPY apps ./apps
COPY libs ./libs

RUN node scripts/prune-workspace.mjs ${SERVICE} --keep @dispatcher/webpack
RUN npx nx build ${SERVICE}
RUN mkdir -p runtime-assets/apps/${SERVICE} && \
  if [ -d apps/${SERVICE}/prisma ]; then \
    cp -R apps/${SERVICE}/prisma runtime-assets/apps/${SERVICE}/prisma; \
  fi && \
  if [ -f apps/${SERVICE}/prisma7.config.ts ]; then \
    cp apps/${SERVICE}/prisma7.config.ts runtime-assets/apps/${SERVICE}/prisma7.config.ts; \
  fi

FROM node:26-slim AS runner

ARG SERVICE
ENV NODE_ENV=production
ENV SERVICE=${SERVICE}

WORKDIR /app

COPY --from=manifests /workspace/package*.json ./
COPY --from=manifests /workspace/apps ./apps
COPY --from=manifests /workspace/libs ./libs

RUN npm ci --omit=dev

COPY --from=builder --chown=node:node /workspace/dist/apps/${SERVICE} ./dist/apps/${SERVICE}
COPY --from=builder --chown=node:node /workspace/runtime-assets ./

USER node

CMD ["sh", "-c", "exec node dist/apps/$SERVICE/main"]
