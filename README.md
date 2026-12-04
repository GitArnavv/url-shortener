# URL Shortener

Full-stack URL shortener with JWT authentication (`url-shortener-api` + `url-shortener-web`).

## Prerequisites

- Java 21+
- Node.js 20+ and npm
- Docker (optional, for PostgreSQL)

## Backend (`url-shortener-api`)

Default profile uses an in-memory H2 database and runs without external setup:

```bash
cd url-shortener-api
./mvnw spring-boot:run
```

Run tests:

```bash
cd url-shortener-api
./mvnw test
```

### PostgreSQL mode

```bash
cd url-shortener-api
docker compose up -d
./mvnw spring-boot:run -Dspring-boot.run.profiles=postgres
```

### Environment Variables

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `8080` | Server port |
| `APP_BASE_URL` | `http://localhost:8080` | Base URL used for generated `shortUrl` |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Comma-separated allowed origins |
| `JWT_SECRET` | Base64 dev key | HMAC-SHA256 signing key (min 32 bytes) |
| `JWT_ACCESS_EXPIRATION_MS` | `900000` | Access token TTL in ms (15m) |
| `JWT_REFRESH_EXPIRATION_MS` | `604800000` | Refresh token TTL in ms (7d) |
| `DATABASE_URL` | `jdbc:postgresql://localhost:5432/url_shortener` | PostgreSQL JDBC URL (`postgres` profile) |
| `DATABASE_USER` | `postgres` | PostgreSQL username |
| `DATABASE_PASSWORD` | `postgres` | PostgreSQL password |

## Frontend (`url-shortener-web`)

```bash
cd url-shortener-web
npm install
npm run dev
```

Lint and build:

```bash
cd url-shortener-web
npm run lint
npm run build
```

### Environment Variables

| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | `""` (uses Vite `/api` proxy) | Optional API base URL |

