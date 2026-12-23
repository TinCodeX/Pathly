# Placeholder Dockerfile for @pathly/api (NestJS).
# Multi-stage production build planned for M3/deployment:
#   1. builder: node:22-alpine + corepack pnpm -> pnpm install --frozen-lockfile ->
#               build @pathly/shared, prisma generate (@pathly/database), build @pathly/api
#   2. runner:  node:22-alpine (non-root) -> copy dist + prod node_modules ->
#               EXPOSE 4000 -> CMD ["node", "apps/api/dist/main.js"]
