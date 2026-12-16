const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp, isBlockedPath } = require('./server');

function request(port, reqPath) {
  return new Promise((resolve, reject) => {
    const req = http.get({ hostname: '127.0.0.1', port, path: reqPath }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks).toString('utf8'),
        });
      });
    });
    req.on('error', reject);
  });
}

test('isBlockedPath rejects server/internal paths and allows app assets', () => {
  assert.equal(isBlockedPath('/server.js'), true);
  assert.equal(isBlockedPath('/package.json'), true);
  assert.equal(isBlockedPath('/scripts/apply-videos.js'), true);
  assert.equal(isBlockedPath('/.env'), true);
  assert.equal(isBlockedPath('/index.html'), false);
  assert.equal(isBlockedPath('/admin.html'), false);
  assert.equal(isBlockedPath('/assets/style.css'), false);
  assert.equal(isBlockedPath('/videos/bus_ex1.mp4'), false);
});

test('Express static server serves app pages and assets and blocks internal files', async () => {
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();

  try {
    const rootRes = await request(port, '/');
    assert.equal(rootRes.status, 200);
    assert.match(rootRes.body, /위험예측훈련/);

    const adminRes = await request(port, '/admin.html');
    assert.equal(adminRes.status, 200);
    assert.match(adminRes.body, /관리자/);

    const configRes = await request(port, '/config.js');
    assert.equal(configRes.status, 200);
    assert.match(configRes.body, /HAZARD_CONFIG/);

    const cssRes = await request(port, '/assets/style.css');
    assert.equal(cssRes.status, 200);

    const healthRes = await request(port, '/health');
    assert.equal(healthRes.status, 200);
    assert.deepEqual(JSON.parse(healthRes.body), { status: 'ok' });

    const blockedRes = await request(port, '/server.js');
    assert.equal(blockedRes.status, 404);

    const blockedPkgRes = await request(port, '/package.json');
    assert.equal(blockedPkgRes.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
