// Zero-dependency static server for WonderSnap. The camera API needs a secure context: http://localhost is one.
//   node server.mjs [port]      ->  http://localhost:5173
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)));
const INITIAL_PORT = Number(process.argv[2] || process.env.PORT || 5173);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.wasm': 'application/wasm', '.task': 'application/octet-stream',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.map': 'application/json',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream',
};

function startServer(port, remainingRetries = 10) {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      let path = normalize(join(ROOT, decodeURIComponent(url.pathname)));
      if (!path.startsWith(ROOT)) { res.writeHead(403).end('forbidden'); return; }
      if ((await stat(path).catch(() => null))?.isDirectory()) path = join(path, 'index.html');
      const body = await readFile(path);
      res.writeHead(200, { 'Content-Type': TYPES[extname(path).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(body);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('not found');
    }
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      if (!process.argv[2] && remainingRetries > 0) {
        console.warn(`[Notice] Port ${port} is already in use, trying http://localhost:${port + 1}...`);
        startServer(port + 1, remainingRetries - 1);
      } else {
        console.error(`\n[Server Error] Port ${port} is already in use (EADDRINUSE).`);
        console.error(`- If an instance is already running, open http://localhost:${port}`);
        console.error(`- To kill the process using port ${port} on Windows:`);
        console.error(`    Stop-Process -Id (Get-NetTCPConnection -LocalPort ${port}).OwningProcess -Force`);
        console.error(`- Or run on another port:`);
        console.error(`    npm start -- ${port + 1}\n`);
        process.exit(1);
      }
    } else {
      throw err;
    }
  });

  server.listen(port, () => console.log(`WonderSnap running at http://localhost:${port}`));
}

startServer(INITIAL_PORT);
