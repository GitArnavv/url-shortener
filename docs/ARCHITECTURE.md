# URL Shortener architecture

## 1. Overview

A React single-page app and a Spring Boot REST API. The API also serves the short-link redirects.

```mermaid
flowchart LR
    Web[React SPA] -->|/api + JWT| API[Spring Boot API]
    Visitor[Visitor] -->|GET /shortCode| API
    API -->|302| Visitor
    API -->|JPA| DB[(H2 or PostgreSQL)]
```

## 2. Backend layers

```mermaid
flowchart TD
    F[JWT filter] --> C[Controllers]
    C --> S[Services]
    S --> R[Repositories]
    R --> D[(Database)]
```

| Package | Responsibility |
|---|---|
| `config` | Security rules, CORS, password hashing |
| `security` | JWT creation, validation and the request filter |
| `controller` | Auth, URL management and redirect endpoints |
| `service` | Business rules and short code generation |
| `repository` | Database queries |
| `entity` / `dto` | Tables / request and response records |
| `exception` | Errors mapped to a common JSON shape |

## 3. Data model

```mermaid
erDiagram
    USERS ||--o{ URLS : owns
    USERS {
        bigint id PK
        string name
        string email UK
        string password_hash
        timestamp created_at
    }
    URLS {
        bigint id PK
        string short_code UK
        string original_url
        bigint click_count
        timestamp created_at
        timestamp expires_at
        bigint user_id FK
    }
```

An index on `(user_id, created_at)` supports the dashboard list.

## 4. Key flows

### Creating a link

1. Accept only `http` and `https` URLs that have a host.
2. Reject an expiry that is not in the future.
3. Use the custom alias (3 to 32 characters) if it is free and not reserved (`api`, `login`, `signup`, `error`).
4. Otherwise generate a 7-character Base62 code with `SecureRandom`, retrying up to 10 times.
5. The unique constraint is the final guard against duplicates.

### Redirect

```mermaid
sequenceDiagram
    participant V as Visitor
    participant A as API
    participant D as Database
    V->>A: GET /{shortCode}
    A->>D: find by short code
    alt not found
        A-->>V: 404
    else expired
        A-->>V: 410
    else active
        A->>D: increment click_count in one UPDATE
        A-->>V: 302 to original URL
    end
```

A `302` keeps browsers from caching the redirect permanently, so later clicks are still counted.

### Authentication

```mermaid
sequenceDiagram
    participant W as Web
    participant A as API
    W->>A: POST /api/auth/login
    A-->>W: access + refresh token
    W->>A: request with expired access token
    A-->>W: 401
    W->>A: POST /api/auth/refresh
    A-->>W: new token pair
    W->>A: retry request
```

- Access tokens last 15 minutes and refresh tokens 7 days. A `type` claim keeps them apart.
- Tokens are stateless and not stored on the server.
- The web app keeps them in `localStorage`. Logout clears them there.

## 5. API

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/signup` | No | Create account |
| POST | `/api/auth/login` | No | Get tokens |
| POST | `/api/auth/refresh` | No | Renew tokens |
| POST | `/api/urls` | Yes | Create a short link |
| GET | `/api/urls` | Yes | List your links |
| DELETE | `/api/urls/{id}` | Yes | Delete your link |
| GET | `/{shortCode}` | No | Redirect |

## 6. Testing

MockMvc integration tests cover auth, alias collisions and validation, redirects and click counts, expiry, and delete ownership.

## 7. Decisions and trade-offs

| Decision | Benefit | Cost |
|---|---|---|
| Random codes | Hard to guess | Needs a collision check |
| Stateless JWT | No token table | Refresh tokens cannot be revoked |
| Counter on the URL row | Simple | A write per redirect, no click history |
| H2 by default | No setup | Data is lost on restart |

## 8. Known limitations

- The `postgres` profile validates the schema, but there are no migrations.
- Concurrent requests for one alias can return `500` instead of `409`.
- Unexpected errors are not logged.
- No rate limiting, and the link list is not paginated.

## 9. Possible next steps

Not built yet: Flyway migrations, Redis caching for redirects, rate limiting and asynchronous click analytics.
