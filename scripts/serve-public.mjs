import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyPublicSiteHeaders } from './security-headers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const port = Number(process.env.PORT || 4173);

const TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
};

function safeFile(urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0]);
  const relative = decoded === '/' ? '/index.html' : decoded;
  const resolved = path.normalize(path.join(root, relative));
  if (!resolved.startsWith(root)) return null;
  return resolved;
}

const server = createServer((req, res) => {
  applyPublicSiteHeaders(res);
  let requested = (req.url || '/').split('?')[0];
  const direct = requested.match(/^\/(privacy|terms|refund|license|store)(?:\/|\/index\.html)?$/);
  if (direct) requested = '/' + direct[1] + '.html';
  let filePath = null;
  try {
    filePath = safeFile(requested);
  } catch {
    res.statusCode = 400;
    res.end('Bad request');
    return;
  }
  const send = (target, status = 200) => {
    const ext = path.extname(target).toLowerCase();
    res.statusCode = status;
    res.setHeader('Content-Type', TYPES[ext] || 'application/octet-stream');
    createReadStream(target).pipe(res);
  };

  if (filePath && existsSync(filePath) && statSync(filePath).isFile()) {
    send(filePath);
    return;
  }

  const index = path.join(root, 'index.html');
  if (existsSync(index) && !path.extname(filePath || '')) {
    send(index);
    return;
  }

  res.statusCode = 404;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.end('Not found');
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Serving ${root} on ${port}`);
});
