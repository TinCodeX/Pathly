import fs from 'node:fs';
import path from 'node:path';

const WORKSPACE_ROOT = process.cwd();
const IGNORED_DIRS = new Set(['node_modules', '.git', '.next', '.turbo', 'dist', 'coverage']);

const EXTRA_FILES = ['.env.example', '.gitignore', 'pnpm-workspace.yaml'];
const CONFIG_EXTENSIONS = new Set(['.json', '.yml', '.yaml']);

function collectFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(fullPath, out);
    } else if (CONFIG_EXTENSIONS.has(path.extname(entry.name))) {
      out.push(fullPath);
    }
  }
  return out;
}

const files = collectFiles(WORKSPACE_ROOT);
for (const rel of EXTRA_FILES) {
  const full = path.join(WORKSPACE_ROOT, rel);
  if (fs.existsSync(full)) {
    files.push(full);
  }
}

const uniqueFiles = [...new Set(files)].sort();
let failures = 0;

for (const file of uniqueFiles) {
  const rel = path.relative(WORKSPACE_ROOT, file);
  const buffer = fs.readFileSync(file);

  if (buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
    console.error(`[check-configs] UTF-8 BOM detected: ${rel}`);
    failures += 1;
  }

  if (path.extname(file) === '.json') {
    try {
      JSON.parse(buffer.toString('utf8'));
    } catch (error) {
      console.error(
        `[check-configs] Invalid JSON in ${rel}: ${error instanceof Error ? error.message : String(error)}`,
      );
      failures += 1;
    }
  }
}

if (failures > 0) {
  console.error(`[check-configs] FAILED (${failures} issue(s) across ${uniqueFiles.length} files).`);
  process.exit(1);
}

console.log(`[check-configs] OK (${uniqueFiles.length} files verified, zero BOMs, valid JSON).`);
