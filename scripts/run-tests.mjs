import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const testsDirCandidates = [
  path.join(root, 'src/hologram/__tests__'),
  path.join(root, 'src/hologram/presence/__tests__'),
  path.join(root, 'src/data/__tests__'),
  path.join(root, 'src/site/__tests__'),
];
const outDir = path.join(root, '.tmp-tests');
mkdirSync(outDir, { recursive: true });

const testFiles = testsDirCandidates.flatMap((dir) => {
  try {
    return readdirSync(dir)
      .filter((name) => name.endsWith('.test.ts') && name !== 'daisyAdapter.test.ts')
      .map((name) => path.join(dir, name));
  } catch {
    return [];
  }
});

if (testFiles.length === 0) {
  console.error('No test files found.');
  process.exit(1);
}

let failed = 0;
for (const file of testFiles) {
  const outfile = path.join(outDir, `${path.basename(file, '.ts')}.mjs`);
  await build({
    entryPoints: [file],
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile,
    logLevel: 'silent',
    define: {
      'import.meta.env': '{}',
    },
  });
  const result = spawnSync(process.execPath, [outfile], {
    stdio: 'inherit',
    cwd: root,
  });
  if (result.status !== 0) failed += 1;
}

if (failed > 0) {
  console.error(`${failed} test file(s) failed.`);
  process.exit(1);
}

console.log(`All ${testFiles.length} test file(s) passed.`);
