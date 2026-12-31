<div align="center">

# 🚀 Dispatcher

**A distributed job dispatcher built with NestJS, GraphQL, gRPC, Pulsar and PostgreSQL.**

[![Nx](https://img.shields.io/badge/Nx-24-143055?logo=nx&logoColor=white)](https://nx.dev)
[![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?logo=nestjs&logoColor=white)](https://nestjs.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![GraphQL](https://img.shields.io/badge/GraphQL-Apollo-E10098?logo=graphql&logoColor=white)](https://graphql.org)
[![gRPC](https://img.shields.io/badge/gRPC-Protobuf-244c5a?logo=grpc&logoColor=white)](https://grpc.io)
[![Pulsar](https://img.shields.io/badge/Apache-Pulsar-188FFF?logo=apachepulsar&logoColor=white)](https://pulsar.apache.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma-4169E1?logo=postgresql&logoColor=white)](https://www.prisma.io)
[![Kubernetes](https://img.shields.io/badge/Kubernetes-Helm-326CE5?logo=kubernetes&logoColor=white)](https://helm.sh)

</div>

---

## 📖 Overview

**Dispatcher** is an Nx monorepo containing three NestJS microservices and a set of shared libraries. Users authenticate through the `auth` service (JWT in an `httpOnly` cookie), submit jobs through the `jobs` GraphQL API, and `executor` workers consume and process those jobs from Apache Pulsar.

```mermaid
flowchart LR
    Client(["🧑‍💻 Client / GraphiQL"])

    subgraph Auth["🔐 auth :3000 / gRPC :5000"]
        AuthAPI["GraphQL API"]
        AuthGRPC["gRPC Server"]
        AuthDB[(PostgreSQL)]
        AuthAPI --> AuthDB
        AuthGRPC --> AuthDB
    end

    subgraph Jobs["📋 jobs :3001"]
        JobsAPI["GraphQL API"]
    end

    subgraph Executor["⚙️ executor :3002"]
        Worker["Pulsar Consumers"]
    end

    Pulsar{{"💠 Apache Pulsar"}}

    Client -- "login / users (cookie)" --> AuthAPI
    Client -- "jobs / executeJob (cookie)" --> JobsAPI
    JobsAPI -- "gRPC Authenticate(token)" --> AuthGRPC
    JobsAPI -- "produce job messages" --> Pulsar
    Pulsar -- "consume job messages" --> Worker
```

| Service        | Transport             | Port            | Responsibility                                                  |
| -------------- | --------------------- | --------------- | --------------------------------------------------------------- |
| **`auth`**     | GraphQL (HTTP) + gRPC | `3000` / `5000` | User management, login, JWT issuance, remote token verification |
| **`jobs`**     | GraphQL (HTTP)        | `3001`          | Job catalog discovery, validation, publishing to Pulsar         |
| **`executor`** | Pulsar consumer       | `3002`          | Consumes job messages and executes workloads (e.g. Fibonacci)   |

---

## 🧩 Features

- 🔑 **Centralized authentication** — JWT stored in `httpOnly` cookies; downstream services verify tokens remotely over gRPC and never touch `JWT_SECRET` or the users DB. See [AUTHENTICATION.md](./AUTHENTICATION.md).
- 📡 **GraphQL APIs** — Apollo driver with auto-generated schema, GraphiQL in non-production, and a request/response logging plugin.
- 🧭 **Decorator-driven jobs** — Jobs register themselves via `@Job({ name, description })`; `JobsService` discovers them at boot through `DiscoveryService`.
- ✅ **Input validation everywhere** — Global `ValidationPipe` (`whitelist: true`) and `class-validator` validation on job payloads before publishing.
- 📨 **Pulsar messaging** — Batched producers, JSON serialization, shared subscription, manual acknowledgement with error logging.
- 🗄️ **Prisma + PostgreSQL** — Typed Prisma client (`prisma-client` generator) with the `@prisma/adapter-pg` driver adapter.
- 🐳 **Containerized & deployable** — Single multi-stage Dockerfile parameterized per service, Docker Compose for local infra, and a Helm chart with Pulsar + PostgreSQL dependencies.
- 🧪 **Quality gates** — Nx lint/format (oxlint/oxfmt), Jest tests, lefthook pre-commit hooks, and GitHub Actions CI.
- ☸️ **Local Kubernetes workflow** — Helm chart deployed to Minikube backed by a local [Floci](https://github.com/floci-io/floci) ECR registry.

---

## 🗂️ Project Structure

```text
dispatcher/
├── apps/
│   ├── auth/        # 🔐 Auth service: GraphQL + gRPC + Prisma/PostgreSQL
│   ├── jobs/        # 📋 Jobs service: GraphQL API + Pulsar producer
│   └── executor/    # ⚙️ Executor: Pulsar consumers / job runners
├── libs/
│   ├── graphql/     # @dispatcher/graphql  GraphQL config, guards, logging plugin, models
│   ├── grpc/        # @dispatcher/grpc     auth.proto, generated types, gRPC config & interceptor
│   ├── nestjs/      # @dispatcher/nestjs   Bootstrap, pino logger module
│   ├── prisma/      # @dispatcher/prisma   Prisma module & service factory
│   ├── pulsar/      # @dispatcher/pulsar   Pulsar client/consumer, job topics & payloads
│   └── webpack/     # @dispatcher/webpack  Shared webpack/Nx build plugins
├── helm/dispatcher/ # ☸️ Helm chart (pulsar + postgresql deps, service deployments)
├── scripts/         # Helper scripts (Fibonacci demo client)
├── docker-compose.yaml
├── Makefile
└── AUTHENTICATION.md
```

### Shared Libraries

| Library        | Import                | Highlights                                                                                                          |
| -------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `libs/graphql` | `@dispatcher/graphql` | `GraphQLModuleConfig`, `GqlContext`, `GqlAuthGuard` (remote gRPC verification), `GqlLoggingPlugin`, `AbstractModel` |
| `libs/grpc`    | `@dispatcher/grpc`    | `auth.proto`, `ts-proto` generated types, `GrpcConfig`, `GrpcLoggingInterceptor`                                    |
| `libs/nestjs`  | `@dispatcher/nestjs`  | `setupBootstrap` (prefix `/api`, validation pipe, cookie-parser, pino, shutdown hooks), `LoggerModule`              |
| `libs/prisma`  | `@dispatcher/prisma`  | `PrismaModule.forRoot()`, `createPrismaService()` with `PrismaPg` adapter                                           |
| `libs/pulsar`  | `@dispatcher/pulsar`  | `PulsarModule`, `PulsarClient`, `PulsarConsumer`, serialize helpers, `Jobs` topics, `FibonacciData`                 |
| `libs/webpack` | `@dispatcher/webpack` | Shared node webpack config, proto asset copy, workspace module externals                                            |

---

## 🔄 How It Works

### 1. Authentication & Authorization

```mermaid
sequenceDiagram
    actor Client
    participant Auth as auth GraphQL
    participant AuthRPC as auth gRPC
    participant Jobs as jobs GraphQL

    Client->>Auth: mutation login(email, password)
    Auth-->>Client: Set-Cookie Authentication=<JWT> (httpOnly)

    Client->>Jobs: query jobs (Cookie: Authentication)
    Jobs->>AuthRPC: gRPC Authenticate({ token })
    AuthRPC-->>Jobs: { id, email }
    Jobs-->>Client: [Job]
```

> Full sequence, guard mechanics and component breakdown live in **[AUTHENTICATION.md](./AUTHENTICATION.md)**.

### 2. Job Execution Pipeline

```mermaid
sequenceDiagram
    actor Client
    participant Jobs as jobs service
    participant Pulsar as Apache Pulsar
    participant Executor as executor

    Client->>Jobs: mutation executeJob(name, data)
    Jobs->>Jobs: Discover @Job by name
    Jobs->>Jobs: Validate payload(s) with class-validator
    Jobs->>Pulsar: Produce messages to topic "fibonacci"
    Jobs-->>Client: Job metadata
    Pulsar-->>Executor: Deliver message(s)
    Executor->>Executor: Run Fibonacci(iterations)
    Executor->>Pulsar: Acknowledge
```

Jobs are registered with the `@Job` decorator and extend `AbstractJob<T>`. Each job declares a `messageClass` for payload validation and a Pulsar topic; `execute` accepts a single payload or an array of payloads.

---

## ⚙️ Prerequisites

| Tool                                             | Purpose                                     |
| ------------------------------------------------ | ------------------------------------------- |
| **Node.js** 24+ and **npm** 11+                  | Workspace install, build, test              |
| **Protocol Buffers compiler (`protoc`)**         | Generates gRPC TypeScript types             |
| **Docker**                                       | PostgreSQL, Pulsar, image builds, local ECR |
| **GNU Make**                                     | Task shortcuts                              |
| **Helm**, **kubectl**, **Minikube**, **AWS CLI** | Kubernetes deployment workflow (optional)   |

---

## 🚀 Getting Started

```bash
# 1. Install workspace dependencies
npm ci

# 2. Start PostgreSQL and Pulsar
make up

# 3. Configure environment files
#    apps/auth/.env, apps/jobs/.env, apps/executor/.env (see table below)

# 4. Run database migrations & generate the Prisma client
make migrate-db SERVICE=auth

# 5. Start services (all at once or one by one)
make run-all
make run SERVICE=auth
make run SERVICE=jobs
make run SERVICE=executor
```

### Environment Variables

| Variable                | Service(s)         | Description                                                                     |
| ----------------------- | ------------------ | ------------------------------------------------------------------------------- |
| `PORT`                  | all                | HTTP listening port (`3000` auth, `3001` jobs, `3002` executor)                 |
| `DATABASE_URL`          | `auth`             | PostgreSQL connection string                                                    |
| `JWT_SECRET`            | `auth`             | Secret used to sign and verify JWTs                                             |
| `JWT_EXPIRATION_MS`     | `auth`             | JWT/cookie lifetime in milliseconds (default `28800000` = 8h)                   |
| `AUTH_GRPC_SERVICE_URL` | `auth`, `jobs`     | gRPC bind address for `auth`, target address for `jobs` (e.g. `auth-grpc:5000`) |
| `PULSAR_SERVICE_URL`    | `jobs`, `executor` | Pulsar broker URL, e.g. `pulsar://localhost:6650`                               |
| `NODE_ENV`              | all                | `production` disables pretty logs/GraphiQL and enables secure cookies           |

> Note: `jobs` reaches `auth` via the gRPC client configured by `GrpcConfig` (`PACKAGES.Auth` + `proto/auth.proto`).

### Example GraphQL Calls

**Auth** — `http://localhost:3000/graphql`

```graphql
mutation Login {
  login(loginInput: { email: "user@example.com", password: "secret" }) {
    id
    email
  }
}

query Health {
  health
}
```

**Jobs** — `http://localhost:3001/graphql` (send the `Authentication` cookie)

```graphql
query Jobs {
  jobs {
    name
    description
  }
}

mutation ExecuteJob {
  executeJob(
    executeJobInput: { name: "Fibonacci", data: [{ iterations: 100 }, { iterations: 200 }] }
  ) {
    name
    description
  }
}
```

A ready-made end-to-end client (login → execute Fibonacci) is available via `make run-script`.

---

## 🛠️ Makefile Cheat Sheet

`SERVICE` defaults to `jobs`; override with `SERVICE=auth|jobs|executor`.

| Command                                              | Description                                             |
| ---------------------------------------------------- | ------------------------------------------------------- |
| `make run-all`                                       | Serve `auth`, `jobs`, `executor` concurrently           |
| `make build-all` / `make lint-all` / `make test-all` | Run Nx targets across the workspace                     |
| `make check-affected`                                | Lint, test and build affected projects vs `origin/main` |
| `make format SERVICE=auth`                           | Format a project                                        |
| `make generate-types SERVICE=auth`                   | Generate Prisma types                                   |
| `make migrate-db SERVICE=auth`                       | Run Prisma migrations                                   |
| `make prisma-studio SERVICE=auth`                    | Open Prisma Studio                                      |
| `make up` / `make down`                              | Start / stop Docker Compose infra (PostgreSQL, Pulsar)  |
| `make docker-build-all`                              | Build all service Docker images                         |
| `make run-script`                                    | Run the Fibonacci demo script                           |
| `make gen-proto SERVICE=grpc`                        | Regenerate gRPC types from `.proto` files               |
| `make run-ci`                                        | Run GitHub Actions locally with `act`                   |

### ☸️ Kubernetes / Helm Workflow

```mermaid
flowchart LR
    A["make floci-up"] --> B["make floci-ecr-push-all"]
    B --> C["make setup-minikube"]
    C --> D["make deploy"]
    D --> E["push git-SHA images + helm upgrade --install + rollout status"]
```

| Command                                      | Description                                                                                           |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `make floci-up` / `make floci-down`          | Start / stop local Floci AWS (ECR) emulator                                                           |
| `make floci-ecr-push-all`                    | Build and push all service images tagged with the git SHA (keeps last 3 per repo) to Floci ECR        |
| `make floci-ecr-prune SERVICE=auth`          | Delete all but the last 3 images from a Floci ECR repo                                                |
| `make setup-minikube`                        | Start Minikube and configure insecure ECR registry                                                    |
| `make helm-dependency-update`                | Update chart dependencies (Pulsar, PostgreSQL)                                                        |
| `make deploy`                                | Full pipeline: deps → Floci → images → Minikube → Helm install/upgrade with SHA tags → rollout status |
| `make rollback-helm` / `make uninstall-helm` | Roll back or remove the release                                                                       |

The Helm chart lives in [`helm/dispatcher`](./helm/dispatcher) and deploys `auth` (HTTP + gRPC services), `jobs`, `executor`, plus single-node Pulsar and PostgreSQL dependencies.

---

## 🧪 Testing, Linting & CI

| Tool         | Command / Config                                        |
| ------------ | ------------------------------------------------------- |
| **Jest**     | `make test-all` (`*.spec.ts`)                           |
| **oxlint**   | `make lint-all`, configured via `.oxlintrc.json`        |
| **oxfmt**    | `make format`, configured via `.oxfmtrc.json`           |
| **lefthook** | Pre-commit: lint + format staged files (`lefthook.yml`) |

GitHub Actions (`.github/workflows/ci.yml`) runs on push/PR to `main`:

```text
npm ci → lint-all → test-all → build-all
      → verify generated proto types are clean
      → start Floci → build & push all images to ECR
      → verify pushed image tags
```

---

## 📚 Tech Stack

| Layer          | Technology                                                    |
| -------------- | ------------------------------------------------------------- |
| Monorepo       | Nx 24, npm workspaces                                         |
| Runtime        | Node.js, NestJS 12, TypeScript 6                              |
| APIs           | GraphQL (Apollo), gRPC (`@grpc/grpc-js`, ts-proto)            |
| Messaging      | Apache Pulsar (`pulsar-client`)                               |
| Database       | PostgreSQL, Prisma 7 (`@prisma/adapter-pg`)                   |
| Auth           | JWT (`@nestjs/jwt`), Passport JWT, bcryptjs, httpOnly cookies |
| Validation     | class-validator, class-transformer                            |
| Logging        | pino / nestjs-pino, custom GraphQL & gRPC logging             |
| Build & Deploy | webpack, Docker, Helm, Minikube, Floci ECR                    |

---

## 📄 Additional Documentation

- **[AUTHENTICATION.md](./AUTHENTICATION.md)** — Deep dive into the centralized auth architecture, sequence diagrams, and component responsibilities.
- **[TODO.md](./TODO.md)** — Planned improvements (e.g. `Result` types, Sentry tracing, dependency audit).
