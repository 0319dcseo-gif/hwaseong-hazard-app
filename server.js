const express = require('express');
const path = require('path');

const BLOCKED_EXACT_PATHS = new Set([
  '/server.js',
  '/server.test.js',
  '/package.json',
  '/package-lock.json',
  '/metadata.json',
]);

function isBlockedPath(pathname) {
  if (BLOCKED_EXACT_PATHS.has(pathname)) return true;
  if (pathname === '/scripts' || pathname.startsWith('/scripts/')) return true;
  if (pathname === '/node_modules' || pathname.startsWith('/node_modules/')) return true;
  if (pathname.split('/').some((segment) => segment.startsWith('.'))) return true;
  return false;
}

function createApp() {
  const app = express();
  const rootDir = __dirname;

  app.use((req, res, next) => {
    let cleanPath;
    try {
      cleanPath = decodeURIComponent(req.path || '/');
    } catch {
      return res.status(400).send('Bad Request');
    }
    if (isBlockedPath(cleanPath)) {
      return res.status(404).send('Not Found');
    }
    next();
  });

  app.use(
    express.static(rootDir, {
      dotfiles: 'deny',
      index: 'index.html',
      extensions: ['html'],
    })
  );

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/', (_req, res) => {
    res.sendFile(path.join(rootDir, 'index.html'));
  });

  return app;
}

if (require.main === module) {
  const app = createApp();
  const PORT = Number(process.env.PORT) || 3000;
  const HOST = '0.0.0.0';
  app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT}`);
  });
}

module.exports = { createApp, isBlockedPath };
