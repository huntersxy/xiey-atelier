import { spawnSync } from 'node:child_process';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const WEB_DIR = join(ROOT_DIR, 'apps', 'web');
const ROUTES_DIR = join(WEB_DIR, 'src', 'routes');
const ROUTE_TREE_FILE = join(WEB_DIR, 'src', 'routeTree.gen.ts');
const TSR_CONFIG_FILE = join(WEB_DIR, 'tsr.config.json');
const STAMP_FILE = join(ROOT_DIR, 'node_modules', '.cache', 'tsr', 'routes.sig');

async function collectFileEntries(dir, prefix = '') {
  const entries = await readdir(dir, { withFileTypes: true });
  const results = [];

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    const relPath = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) {
      const nested = await collectFileEntries(fullPath, relPath);
      results.push(...nested);
    } else if (entry.isFile()) {
      const info = await stat(fullPath);
      results.push(`${relPath}:${String(info.size)}:${String(Math.trunc(info.mtimeMs))}`);
    }
  }

  return results;
}

async function computeSignature() {
  const [routeEntries, configStat] = await Promise.all([
    collectFileEntries(ROUTES_DIR),
    stat(TSR_CONFIG_FILE),
  ]);
  routeEntries.sort();
  routeEntries.push(
    `tsr.config.json:${String(configStat.size)}:${String(Math.trunc(configStat.mtimeMs))}`,
  );
  return routeEntries.join('\n');
}

async function exists(filePath) {
  try {
    await stat(filePath);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const signature = await computeSignature();
  const hasRouteTree = await exists(ROUTE_TREE_FILE);

  if (hasRouteTree) {
    try {
      const previous = await readFile(STAMP_FILE, 'utf8');
      if (previous === signature) {
        return;
      }
    } catch {
      // Cache stamp missing; regenerate routes below.
    }
  }

  const result = spawnSync('bun', ['run', '--cwd', WEB_DIR, 'routes:gen'], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }

  await mkdir(dirname(STAMP_FILE), { recursive: true });
  await writeFile(STAMP_FILE, signature, 'utf8');
}

await main();
