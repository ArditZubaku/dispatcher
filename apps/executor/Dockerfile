FROM node:26-slim AS builder

WORKDIR /workspace

COPY package*.json ./
COPY apps/executor/package.json ./apps/executor/package.json
COPY libs/nestjs/package.json ./libs/nestjs/package.json
COPY libs/pulsar/package.json ./libs/pulsar/package.json

RUN npm ci

COPY nx.json tsconfig*.json jest.config.ts jest.preset.js .oxlintrc.json ./
COPY apps/executor ./apps/executor
COPY libs/nestjs ./libs/nestjs
COPY libs/pulsar ./libs/pulsar
COPY libs/webpack ./libs/webpack

RUN npx nx build executor

FROM node:26-slim AS runner

WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /workspace/package*.json ./
COPY --from=builder /workspace/apps/executor/package.json ./apps/executor/package.json
COPY --from=builder /workspace/libs/pulsar/package.json ./libs/pulsar/package.json

RUN npm ci --omit=dev

COPY --from=builder --chown=node:node /workspace/dist/apps/executor ./dist/apps/executor

USER node

CMD [ "node", "dist/apps/executor/main" ]
