# Placeholder Dockerfile for @pathly/worker (BullMQ background jobs).
# Multi-stage production build planned for M3/deployment:
#   1. builder: node:22-alpine + corepack pnpm -> pnpm install --frozen-lockfile ->
#               build @pathly/shared, prisma generate (@pathly/database), build @pathly/worker
#   2. runner:  node:22-alpine (non-root) -> copy dist + prod node_modules ->
#               CMD ["node", "apps/worker/dist/main.js"]
