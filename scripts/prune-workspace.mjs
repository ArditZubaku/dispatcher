import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const service = args[0];

if (!service) {
  throw new Error('Usage: node scripts/prune-workspace.mjs <app> [--keep <package>]');
}

if (existsSync('.git')) {
  throw new Error(
    'Refusing to prune a local checkout; this script is for Docker build contexts only.',
  );
}

const extraKeeps = [];
for (let i = 1; i < args.length; i++) {
  if (args[i] === '--keep' && args[i + 1]) {
    extraKeeps.push(args[++i]);
  }
}

const packages = new Map();

for (const workspaceDir of ['apps', 'libs']) {
  if (!existsSync(workspaceDir)) {
    continue;
  }

  for (const entry of readdirSync(workspaceDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      continue;
    }

    const dir = join(workspaceDir, entry.name);
    const manifestPath = join(dir, 'package.json');

    if (!existsSync(manifestPath)) {
      continue;
    }

    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    packages.set(manifest.name, {
      dir,
      dependencies: manifest.dependencies ?? {},
    });
  }
}

const serviceName = `@dispatcher/${service}`;

if (!packages.has(serviceName)) {
  throw new Error(`Unknown workspace app: ${serviceName}`);
}

const keep = new Set();
const pending = [serviceName, ...extraKeeps];

while (pending.length) {
  const name = pending.pop();
  if (!name || keep.has(name)) {
    continue;
  }

  keep.add(name);

  const pkg = packages.get(name);
  if (!pkg) {
    continue;
  }

  for (const dependency of Object.keys(pkg.dependencies)) {
    if (dependency.startsWith('@dispatcher/') && packages.has(dependency)) {
      pending.push(dependency);
    }
  }
}

for (const [name, pkg] of packages) {
  if (!keep.has(name)) {
    rmSync(pkg.dir, { recursive: true, force: true });
  }
}
