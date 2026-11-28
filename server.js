/**
 * Prevntiv — development server for the whole frontend (`npm run dev`).
 *
 * One server, one set of routes. Each role area is a single page that handles its own
 * sub-routes in the browser (js/router.js), so every nested path is served the area's page
 * and refreshing any route works:
 *
 *   /                      Welcome            frontend pages/welcome.html
 *   /welcome/...           Welcome, role picker, patient sign-in
 *   /onboarding/...        Patient onboarding (steps, devices, Prevntiv ID)
 *   /patient               Patient dashboard  index.html (founder's app; routes by #hash)
 *   /doctor/login, /doctor/join/...      Clinician sign-in & application   join.html
 *   /hospital/login, /hospital/join/...  Hospital sign-in & application    join.html
 *   /lab/login, /lab/join/...            Lab sign-in & application         join.html
 *   /doctor/...            Doctor portal       doctor.html
 *   /hospital/...          Hospital admin      hospital.html
 *   /lab/...               Lab admin           lab.html
 *   /admin/...             Platform admin      admin.html
 *
 * Static files: /app/* → "frontend pages/"; /assets, /css, /js → the founder's files.
 * Old addresses (index.html, "frontend pages/*.html") redirect to their routes.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 5052;
const ROOT = __dirname;
const PAGES = path.join(ROOT, 'frontend pages');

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

// Application routes → the page that renders them (first match wins).
const ROUTES = [
  [/^\/(welcome(\/.*)?)?$/, path.join(PAGES, 'welcome.html')],
  [/^\/onboarding(\/.*)?$/, path.join(PAGES, 'onboarding.html')],
  [/^\/patient$/, path.join(ROOT, 'index.html')],
  [/^\/(doctor|hospital|lab)\/(login|join)(\/.*)?$/, path.join(PAGES, 'join.html')],
  [/^\/doctor(\/.*)?$/, path.join(PAGES, 'doctor.html')],
  [/^\/hospital(\/.*)?$/, path.join(PAGES, 'hospital.html')],
  [/^\/lab(\/.*)?$/, path.join(PAGES, 'lab.html')],
  [/^\/admin(\/.*)?$/, path.join(PAGES, 'admin.html')],
];

// Static file prefixes → folders.
const STATIC = [
  ['/app/', PAGES],
  ['/assets/', path.join(ROOT, 'assets')],
  ['/css/', path.join(ROOT, 'css')],
  ['/js/', path.join(ROOT, 'js')],
];

// Old page addresses → routes (a redirect keeps any #fragment, which the router converts).
const LEGACY = {
  '/index.html': '/patient',
  '/frontend pages/welcome.html': '/',
  '/frontend pages/onboarding.html': '/onboarding',
  '/frontend pages/doctor.html': '/doctor',
  '/frontend pages/hospital.html': '/hospital',
  '/frontend pages/lab.html': '/lab',
  '/frontend pages/admin.html': '/admin',
};
const JOIN_AREA = { clinical: 'doctor', hospital: 'hospital', lab: 'lab' };

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', ...headers });
  res.end(body);
}

function redirect(res, to) {
  send(res, 302, '', { Location: encodeURI(to) });
}

function sendFile(res, file, pathname) {
  fs.stat(file, (err, stats) => {
    if (err || !stats.isFile()) return notFound(res, pathname);
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': stats.size,
      // Development server: always serve the latest saved file.
      'Cache-Control': 'no-cache'
    });
    const stream = fs.createReadStream(file);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
    console.log(`[200] ${pathname}`);
  });
}

function notFound(res, pathname) {
  console.log(`[404] ${pathname}`);
  // Missing files (anything with an extension) get a plain 404 so broken assets are obvious.
  if (path.extname(pathname)) return send(res, 404, `404 Not Found: ${pathname}`);
  const body = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Page not found · Prevntiv</title><link rel="icon" href="/assets/logo_transparent.png">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:15px/1.5 Inter,system-ui,sans-serif;background:#F4FBF4;color:#191C1A}
main{text-align:center;padding:24px}img{height:22px}h1{font-size:24px;margin:24px 0 6px}p{color:#404943;margin:0 0 20px}
a.btn{display:inline-block;padding:10px 20px;border-radius:10px;background:#006C49;color:#fff;text-decoration:none;font-weight:600}</style></head>
<body><main><img src="/assets/logo_transparent.png" alt="Prevntiv"><h1>Page not found</h1>
<p>There's no screen at <code>${pathname.replace(/[<>&"]/g, '')}</code>.</p><a class="btn" href="/">Go to Prevntiv home</a></main></body></html>`;
  send(res, 404, body, { 'Content-Type': 'text/html; charset=utf-8' });
}

const server = http.createServer((req, res) => {
  let url, pathname;
  try {
    url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    pathname = decodeURIComponent(url.pathname);
  } catch (e) {
    // A malformed address (e.g. a broken %-escape) must not crash the server.
    send(res, 400, '400 Bad Request');
    console.log(`[400] ${req.url}`);
    return;
  }

  // Trailing slashes are equivalent to the bare route (/doctor/ → /doctor).
  if (pathname.length > 1 && pathname.endsWith('/') && !path.extname(pathname)) {
    return redirect(res, pathname.replace(/\/+$/, '') + url.search);
  }

  // Old addresses.
  if (LEGACY[pathname]) return redirect(res, LEGACY[pathname]);
  if (pathname === '/frontend pages/join.html') {
    const area = JOIN_AREA[url.searchParams.get('portal')] || 'doctor';
    return redirect(res, `/${area}/login`);
  }
  if (pathname.startsWith('/frontend pages/')) return redirect(res, '/app/' + pathname.slice('/frontend pages/'.length));
  if (pathname.startsWith('/patient/')) return redirect(res, '/patient');
  if (pathname === '/favicon.ico') return sendFile(res, path.join(ROOT, 'assets', 'logo_transparent.png'), pathname);

  // Static files.
  for (const [prefix, dir] of STATIC) {
    if (pathname.startsWith(prefix)) {
      const file = path.join(dir, path.normalize(pathname.slice(prefix.length)));
      if (!file.startsWith(dir + path.sep)) return send(res, 403, '403 Forbidden');
      return sendFile(res, file, pathname);
    }
  }

  // Application routes.
  for (const [pattern, file] of ROUTES) {
    if (pattern.test(pathname)) return sendFile(res, file, pathname);
  }

  notFound(res, pathname);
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
  const rows = [
    ['Welcome', '/'],
    ['Choose a role', '/welcome/role'],
    ['Patient onboarding', '/onboarding'],
    ['Patient dashboard', '/patient'],
    ['Doctor', '/doctor'],
    ['Hospital admin', '/hospital'],
    ['Lab admin', '/lab'],
    ['Platform admin', '/admin'],
    ['Clinician sign-in', '/doctor/login'],
    ['Hospital sign-in', '/hospital/login'],
    ['Lab sign-in', '/lab/login'],
  ];
  console.log('==========================================================');
  console.log(`  Prevntiv is running on ${url}`);
  console.log('');
  rows.forEach(([label, route]) => console.log(`  ${label.padEnd(21)} ${url}${route}`));
  console.log('');
  console.log('  Press Ctrl+C to stop the server');
  console.log('==========================================================');
});

start(PORT, 10);
