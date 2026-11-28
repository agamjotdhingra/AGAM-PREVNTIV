const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 5050;
const BASE_DIR = __dirname;
const PAGES_DIR = 'frontend pages';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp'
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', ...headers });
  res.end(body);
}

const server = http.createServer((req, res) => {
  let pathname;
  try {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    pathname = decodeURIComponent(parsedUrl.pathname);
  } catch (e) {
    // A malformed address (e.g. a broken %-escape) must not crash the server.
    send(res, 400, '400 Bad Request');
    console.log(`[400] ${req.url}`);
    return;
  }

  if (pathname === '/') {
    pathname = '/index.html';
  }

  // Prevent directory traversal attacks
  const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(BASE_DIR, safePath);
  if (!filePath.startsWith(BASE_DIR)) {
    send(res, 403, '403 Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    // A folder opens its index.html, or welcome.html for the "frontend pages" folder.
    if (!err && stats.isDirectory()) {
      const base = encodeURI(pathname.endsWith('/') ? pathname : pathname + '/');
      const start = ['index.html', 'welcome.html'].find(f => fs.existsSync(path.join(filePath, f)));
      if (start) {
        send(res, 302, '', { Location: base + start });
        return;
      }
    }

    if (err || !stats.isFile()) {
      send(res, 404, `404 Not Found: ${pathname}`);
      console.log(`[404] ${pathname}`);
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stats.size,
      // Development server: always serve the latest saved file.
      'Cache-Control': 'no-cache'
    });

    const readStream = fs.createReadStream(filePath);
    readStream.on('error', () => res.destroy());
    readStream.pipe(res);
    console.log(`[200 OK] ${pathname}`);
  });
});

function start(port, triesLeft) {
  server.once('error', err => {
    if (err.code === 'EADDRINUSE' && triesLeft > 0) {
      console.log(`Port ${port} is in use, trying ${port + 1}…`);
      start(port + 1, triesLeft - 1);
    } else {
      console.error(err.message);
      process.exit(1);
    }
  });
  server.listen(port);
}

server.once('listening', () => {
  const url = `http://localhost:${server.address().port}`;
  const pages = encodeURI(`${url}/${PAGES_DIR}`);
  console.log('==========================================================');
  console.log(`  Prevntiv running on ${url}/`);
  console.log('');
  console.log(`  Patient dashboard   ${url}/`);
  console.log(`  Welcome / roles     ${pages}/welcome.html`);
  console.log(`  Onboarding          ${pages}/onboarding.html`);
  console.log(`  Professional access ${pages}/join.html`);
  console.log(`  Doctor              ${pages}/doctor.html`);
  console.log(`  Hospital Admin      ${pages}/hospital.html`);
  console.log(`  Lab Admin           ${pages}/lab.html`);
  console.log(`  Platform Admin      ${pages}/admin.html`);
  console.log('');
  console.log('  Press Ctrl+C to stop the server');
  console.log('==========================================================');
});

start(PORT, 10);
