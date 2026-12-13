// Local static server for playing and taking screenshots of "Sunset on the Glass Lake" (Sunset on the Glass Lake).
// Run: node serve.ts [--port 8080]

import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function parsePort(argv: string[]): number {
  const idx = argv.indexOf('--port');
  if (idx === -1) return 8080;
  const parsed = Number(argv[idx + 1]);
  return Number.isInteger(parsed) && parsed > 0 && parsed < 65536 ? parsed : 8080;
}

const repoDir = dirname(fileURLToPath(import.meta.url));
const gameDir = resolve(repoDir, 'game');
const port = parsePort(process.argv.slice(2));

const server = createServer((req, res) => {
  const reqUrl = new URL(req.url ?? '/', `http://127.0.0.1:${port}`);
  let relPath: string;
  try {
    relPath = decodeURIComponent(reqUrl.pathname);
  } catch {
    res.writeHead(400).end('Invalid request');
    return;
  }
  if (relPath.endsWith('/')) relPath += 'index.html';

  const fullPath = resolve(join(gameDir, normalize(relPath)));
  if (fullPath !== gameDir && !fullPath.startsWith(gameDir + sep)) {
    res.writeHead(403).end('Access denied');
    return;
  }

  let fileSize = 0;
  try {
    const info = statSync(fullPath);
    if (!info.isFile()) throw new Error('not a file');
    fileSize = info.size;
  } catch {
    res.writeHead(404).end('File not found');
    return;
  }

  const ext = extname(fullPath).toLowerCase();
  res.writeHead(200, {
    'content-type': CONTENT_TYPES[ext] ?? 'application/octet-stream',
    'content-length': fileSize,
    'cache-control': 'no-store',
  });
  createReadStream(fullPath).pipe(res);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Sunset on the Glass Lake running at http://127.0.0.1:${port}`);
});
