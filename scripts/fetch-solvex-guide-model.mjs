import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = 'https://grab3d.com/dl/woman-in-sweater-rigged/woman-in-sweater-rigged.glb';
const destination = resolve(dirname(fileURLToPath(import.meta.url)), '../public/models/solvex-guide.glb');

const response = await fetch(source, {
  redirect: 'follow',
  headers: { 'user-agent': 'SOLVEX-public-site-asset-build/1.0' },
});

if (!response.ok) {
  throw new Error(`Unable to fetch SOLVEX holographic model: HTTP ${response.status}`);
}

const bytes = Buffer.from(await response.arrayBuffer());
if (bytes.length < 20 * 1024 || bytes.length > 30 * 1024 * 1024) {
  throw new Error(`Unexpected SOLVEX model size: ${bytes.length} bytes`);
}
if (bytes.toString('ascii', 0, 4) !== 'glTF') {
  throw new Error('Downloaded SOLVEX model is not a binary glTF (GLB) file');
}

await mkdir(dirname(destination), { recursive: true });
await writeFile(destination, bytes);
console.log(`Downloaded and validated SOLVEX guide GLB (${bytes.length} bytes)`);
