# Placeholder Dockerfile for @pathly/web (Next.js App Router).
# Multi-stage production build planned for M3/deployment:
#   1. builder: node:22-alpine + corepack pnpm -> pnpm install --frozen-lockfile ->
#               build @pathly/shared & @pathly/web (NEXT_PUBLIC_API_BASE_URL=/api/v1)
#   2. runner:  node:22-alpine (non-root) -> serve Next.js build ->
#               EXPOSE 3000 -> CMD ["pnpm", "--filter", "@pathly/web", "start"]
