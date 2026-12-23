# Nginx Reverse Proxy & Environment Notes

Placeholder reverse-proxy notes for routing Pathly services under a single origin (required for `HttpOnly` + `SameSite` session cookies across web and API without cross-site friction).

## Routing Rules

| Path Prefix | Upstream Service | Local Dev Port | Notes |
|---|---|---|---|
| `/api/v1/` | `apps/api` (NestJS) | `4000` | Forward `Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`, and `X-Request-ID`. |
| `/api/v1/docs` | `apps/api` (Swagger UI) | `4000` | Restrict or disable publicly in production if desired. |
| `/` | `apps/web` (Next.js) | `3000` | Default upstream; forward upgrade headers only if needed. |

### Minimal Reference Location Blocks

```nginx
location /api/v1/ {
    proxy_pass http://api_upstream;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Request-ID $http_x_request_id;
}

location / {
    proxy_pass http://web_upstream;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

## Environment Matrix (Database & Redis)

| Environment | PostgreSQL | Redis | Routing |
|---|---|---|---|
| **Local dev** | Docker `pathly-postgres` (`localhost:5433 -> 5432`) via `DATABASE_URL` in root `.env` (remapped from `5432` to avoid native Windows PostgreSQL 18 conflict). | Docker `pathly-redis` (`localhost:6379 -> 6379`) via `REDIS_URL`. | Next.js dev rewrite proxies `/api/v1/*` to `http://localhost:4000/api/v1/*`. |
| **Staging** | **Neon Postgres**: set `DATABASE_URL` to the **pooled** connection string for runtime (`api`/`worker`) and `DIRECT_URL` to the **direct** (non-pooled) connection string for Prisma migrations (`prisma migrate deploy`). | Managed Redis (TLS `rediss://...`) via `REDIS_URL`. | Single domain reverse proxy (or platform routing) serving `/` and `/api/v1`. |
| **Production** | Managed PostgreSQL with pooled runtime URL (`DATABASE_URL`) + direct migration URL (`DIRECT_URL`). | Managed Redis (TLS `rediss://...`) via `REDIS_URL`. | TLS terminated at Nginx/edge; set `Secure` cookies and strict `WEB_ORIGIN`. |

> **Prisma note:** When enabling `DIRECT_URL` for Neon staging, add `directUrl = env("DIRECT_URL")` to `datasource db` in `packages/database/prisma/schema.prisma` (or set `DIRECT_URL=$DATABASE_URL` in local `.env` so local commands continue to work unchanged).
