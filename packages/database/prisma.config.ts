import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'prisma/config';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(currentDir, '../../.env');

if (fs.existsSync(rootEnvPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(rootEnvPath);
}

export default defineConfig({
  schema: path.resolve(currentDir, 'prisma/schema.prisma'),
  migrations: {
    path: path.resolve(currentDir, 'prisma/migrations'),
    seed: 'node --experimental-strip-types prisma/seed.ts',
  },
});
