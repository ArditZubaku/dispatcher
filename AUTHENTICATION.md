# Authentication Architecture

Authentication is centralized in the **`auth`** microservice using **JWTs stored in `httpOnly` cookies**. Other microservices (like **`jobs`**) never touch `JWT_SECRET` or the users database—they delegate token verification to **`auth`** over **gRPC**.

---

## High-Level Topology

```mermaid
flowchart LR
    Client["Client (Browser / GraphiQL)"]

    subgraph Auth["auth service (HTTP + gRPC)"]
        AuthGQL["GraphQL API\n(AuthResolver, UserResolver)"]
        AuthGRPC["gRPC Server\n(AuthController)"]
        JwtGuard["GqlJwtAuthGuard / JwtAuthGuard"]
        JwtStrat["JwtStrategy\n(passport-jwt)"]
        AuthSvc["AuthService + UserService"]
        DB[(PostgreSQL / Prisma)]

        AuthGQL --> AuthSvc
        AuthGQL --> JwtGuard
        AuthGRPC --> JwtGuard
        JwtGuard --> JwtStrat
        AuthSvc --> DB
        AuthGRPC --> AuthSvc
    end

    subgraph Jobs["jobs service (HTTP)"]
        JobsGQL["GraphQL API\n(JobsResolver)"]
        RemoteGuard["GqlAuthGuard\n(@dispatcher/common)"]
        JobsGQL --> RemoteGuard
    end

    Client -- "1. login mutation\n← Set-Cookie: Authentication=<JWT>" --> AuthGQL
    Client -- "2. users query\nCookie: Authentication=<JWT>" --> AuthGQL
    Client -- "3. jobs query\nCookie: Authentication=<JWT>" --> JobsGQL
    RemoteGuard -- "4. gRPC Authenticate({ token })\n← { id, email }" --> AuthGRPC
```

---

## Flow 1: Login (`auth` Service)

The client logs in via GraphQL. `auth` verifies credentials against Prisma/bcrypt, signs a JWT containing `{ userId }`, and writes it into an `httpOnly` cookie named `Authentication`.

```mermaid
sequenceDiagram
    actor Client
    participant Resolver as AuthResolver
    participant Service as AuthService
    participant Users as UserService / Prisma
    participant JWT as JwtService

    Client->>Resolver: mutation login(email, password)
    Resolver->>Service: login(input, ctx.res)
    Service->>Users: getUser({ email })
    Users-->>Service: User (with hashed password)
    Service->>Service: bcrypt.compare(password, user.password)
    alt Invalid email or password
        Service-->>Client: 401 UnauthorizedException
    else Valid credentials
        Service->>JWT: signAsync({ userId: user.id })
        JWT-->>Service: accessToken (JWT)
        Service->>Service: res.cookie('Authentication', accessToken, { httpOnly: true, expires, secure })
        Service-->>Client: User + Set-Cookie: Authentication=<JWT>
    end
```

---

## Flow 2: Protected Resolver Inside `auth` (Local JWT Verification)

Protected resolvers inside `auth` (e.g., `UserResolver.findAll`) verify the cookie locally using Passport's `jwt` strategy.

```mermaid
sequenceDiagram
    actor Client
    participant CP as cookie-parser
    participant Guard as GqlJwtAuthGuard
    participant Strat as JwtStrategy (passport-jwt)
    participant Resolver as UserResolver.findAll

    Client->>CP: query users (Cookie: Authentication=<JWT>)
    CP->>Guard: req.cookies.Authentication populated
    Guard->>Guard: getRequest(ctx) → extracts HTTP req from GQL context
    Guard->>Strat: AuthGuard('jwt') runs Passport JWT strategy
    Strat->>Strat: Extract token from req.cookies.Authentication
    Strat->>Strat: Verify signature & expiry with JWT_SECRET
    Strat->>Strat: validate(payload) → returns { userId }
    Strat-->>Guard: attaches { userId } to req.user
    Guard-->>Resolver: allow (req.user available via @CurrentUser())
    Resolver-->>Client: [User]
```

---

## Flow 3: Protected Resolver in `jobs` (Remote gRPC Verification)

`jobs` has **no** `JWT_SECRET` and **no** database access. Its resolvers use the shared `GqlAuthGuard` from `@dispatcher/common`, which forwards the cookie's JWT to `auth` over gRPC.

```mermaid
sequenceDiagram
    actor Client
    participant CP as cookie-parser (jobs)
    participant RemoteGuard as GqlAuthGuard (@dispatcher/common)
    participant GRPC as gRPC AuthService.Authenticate
    participant LocalGuard as JwtAuthGuard (auth)
    participant Strat as JwtStrategy (auth)
    participant Ctrl as AuthController (auth)
    participant Users as UserService / Prisma
    participant Resolver as JobsResolver.getJobs

    Client->>CP: query jobs (Cookie: Authentication=<JWT>)
    CP->>RemoteGuard: req.cookies.Authentication populated
    RemoteGuard->>RemoteGuard: Extract token from req.cookies.Authentication
    alt No cookie
        RemoteGuard-->>Client: Forbidden (returns false)
    end

    RemoteGuard->>GRPC: authClient.authenticate({ token })
    GRPC->>LocalGuard: @UseGuards(JwtAuthGuard)
    LocalGuard->>Strat: AuthGuard('jwt') runs Passport JWT strategy
    Strat->>Strat: No 'cookies' in request → extracts request.token
    Strat->>Strat: Verify JWT with JWT_SECRET → { userId }
    Strat-->>LocalGuard: attaches { userId } to request.user
    LocalGuard-->>Ctrl: allow

    Ctrl->>Users: getUser({ id: request.user.userId })
    Users-->>Ctrl: { id, email, ... }
    Ctrl-->>GRPC: AuthenticateResponse { id, email }
    GRPC-->>RemoteGuard: Observable<{ id, email }>

    alt gRPC succeeds
        RemoteGuard->>RemoteGuard: req.user = response ({ id, email })
        RemoteGuard-->>Resolver: allow (returns true)
        Resolver-->>Client: [Job]
    else Invalid token / gRPC error
        RemoteGuard-->>Client: Forbidden (catchError → returns false)
    end
```

---

## Dual-Mode `JwtStrategy`

A single `JwtStrategy` in `auth` handles **both** HTTP GraphQL requests and incoming gRPC calls:

```mermaid
flowchart TD
    In["Incoming request to JwtStrategy"] --> Check{"'cookies' in request?"}
    Check -- "Yes (HTTP / GraphQL)" --> Cookie["request.cookies?.Authentication"]
    Check -- "No (gRPC AuthenticateRequest)" --> Token["request.token"]
    Cookie --> Verify["Verify JWT with JWT_SECRET"]
    Token --> Verify
    Verify --> Validate["validate(payload) → { userId }"]
    Validate --> Attach["Attached to request.user"]
```

---

## Role of Each Component

| Component                          | Location                                                 | Role                                                                                                                                                                                                                                 |
| ---------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **`cookie-parser`**                | `apps/auth/src/main.ts`, `apps/jobs/src/main.ts`         | Parses the `Cookie` header into `req.cookies` on every incoming HTTP request.                                                                                                                                                        |
| **`GraphQLModuleConfig`**          | `libs/common/src/lib/graphql/module.config.ts`           | Passes `{ req, res }` into the GraphQL context (`GQLContext`) so resolvers and guards can read cookies and set response cookies.                                                                                                     |
| **`AuthResolver` & `AuthService`** | `apps/auth/src/app/auth/`                                | Handles `login` mutation: validates email/password with `bcryptjs`, signs JWT (`{ userId }`), and sets the `httpOnly` `Authentication` cookie.                                                                                       |
| **`JwtStrategy`**                  | `apps/auth/src/app/auth/strategies/jwt.strategy.ts`      | Passport JWT strategy that extracts the token from `req.cookies.Authentication` (HTTP) **or** `request.token` (gRPC), verifies it with `JWT_SECRET`, and returns `TokenPayload`.                                                     |
| **`GqlJwtAuthGuard`**              | `apps/auth/src/app/auth/guards/gql-jwt-auth.guard.ts`    | Protects GraphQL resolvers **inside `auth`** (e.g., `UserResolver.findAll`). Unwraps `req` from `GqlExecutionContext` and delegates to `AuthGuard('jwt')`.                                                                           |
| **`JwtAuthGuard`**                 | `apps/auth/src/app/auth/guards/jwt-auth.guard.ts`        | Protects the **gRPC** `AuthController.authenticate` handler using `AuthGuard('jwt')` directly (no GraphQL context needed).                                                                                                           |
| **`@CurrentUser()`**               | `apps/auth/src/app/auth/current-user.decorator.ts`       | Parameter decorator that reads `req.user` (`TokenPayload`) from the GraphQL context.                                                                                                                                                 |
| **`AuthController`**               | `apps/auth/src/app/auth/auth.controller.ts`              | Implements the gRPC `AuthService.Authenticate` RPC. Guarded by `JwtAuthGuard`; looks up and returns `{ id, email }` from Prisma.                                                                                                     |
| **`GqlAuthGuard`**                 | `libs/common/src/lib/guards/gql-auth.guard.ts`           | Shared guard used by **other microservices** (e.g., `JobsResolver.getJobs`). Extracts `req.cookies.Authentication`, calls `auth` via gRPC `Authenticate({ token })`, sets `req.user` to `{ id, email }`, and returns `true`/`false`. |
| **`GrpcConfig` & `auth.proto`**    | `libs/common/src/lib/grpc/config.ts`, `proto/auth.proto` | Shared gRPC transport config and Protobuf contract (`AuthenticateRequest { token }` → `AuthenticateResponse { id, email }`) used by both `auth` (server) and `jobs` (client via `ClientsModule`).                                    |
