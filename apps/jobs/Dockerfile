FROM node:26-slim AS builder

WORKDIR /workspace

RUN apt-get update && apt-get install -y --no-install-recommends protobuf-compiler \
  && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
COPY apps/jobs/package.json ./apps/jobs/package.json
COPY libs/graphql/package.json ./libs/graphql/package.json
COPY libs/nestjs/package.json ./libs/nestjs/package.json
COPY libs/grpc/package.json ./libs/grpc/package.json
COPY libs/pulsar/package.json ./libs/pulsar/package.json
COPY libs/prisma/package.json ./libs/prisma/package.json

RUN npm ci

COPY nx.json tsconfig*.json jest.config.ts jest.preset.js .oxlintrc.json ./
COPY apps/jobs ./apps/jobs
COPY libs/graphql ./libs/graphql
COPY libs/nestjs ./libs/nestjs
COPY libs/grpc ./libs/grpc
COPY libs/pulsar ./libs/pulsar
COPY libs/prisma ./libs/prisma
COPY libs/webpack ./libs/webpack

RUN npx nx build jobs

FROM node:26-slim AS runner

WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /workspace/package*.json ./
COPY --from=builder /workspace/apps/jobs/package.json ./apps/jobs/package.json
COPY --from=builder /workspace/libs/graphql/package.json ./libs/graphql/package.json
COPY --from=builder /workspace/libs/grpc/package.json ./libs/grpc/package.json
COPY --from=builder /workspace/libs/pulsar/package.json ./libs/pulsar/package.json
COPY --from=builder /workspace/libs/prisma/package.json ./libs/prisma/package.json

RUN npm ci --omit=dev

COPY --from=builder --chown=node:node /workspace/dist/apps/jobs ./dist/apps/jobs

USER node

CMD [ "node", "dist/apps/jobs/main" ]
