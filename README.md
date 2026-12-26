# URL Shortener

Shorten links, set custom aliases and expiry dates, and track clicks.

## Features

- JWT authentication with access and refresh tokens
- Random 7-character Base62 codes or custom aliases
- Optional link expiry
- Click counts and link management dashboard

## Tech stack

**Backend:** Java 21, Spring Boot 3.4, Spring Security, Spring Data JPA, H2 / PostgreSQL  
**Frontend:** React 19, Vite, Tailwind CSS 4, TanStack Query, React Router

## Quick start

You need JDK 21+ and Node.js 20+.

**1. Backend** (http://localhost:8080, in-memory H2)

```bash
cd url-shortener-api
./mvnw spring-boot:run
```

**2. Frontend** (http://localhost:5173)

```bash
cd url-shortener-web
npm install
npm run dev
```

### PostgreSQL (needs Docker)

```bash
cd url-shortener-api
docker compose up -d
SPRING_JPA_HIBERNATE_DDL_AUTO=update ./mvnw spring-boot:run -Dspring-boot.run.profiles=postgres
```

The override creates the tables, because the project has no migrations yet.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `8080` | Server port |
| `APP_BASE_URL` | `http://localhost:8080` | Prefix of generated short URLs |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Allowed origins |
| `JWT_SECRET` | demo key, override it | Signing key (32+ bytes) |
| `JWT_ACCESS_EXPIRATION_MS` | `900000` | Access token lifetime |
| `JWT_REFRESH_EXPIRATION_MS` | `604800000` | Refresh token lifetime |
| `DATABASE_URL` | `jdbc:postgresql://localhost:5432/url_shortener` | PostgreSQL profile |
| `DATABASE_USER` / `DATABASE_PASSWORD` | `postgres` | PostgreSQL profile |
| `VITE_API_URL` | empty (uses dev proxy) | API base URL for the web app |

## Tests

```bash
cd url-shortener-api && ./mvnw test
```

## Docs

See [Architecture](docs/ARCHITECTURE.md).
