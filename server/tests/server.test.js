const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { io: createClient } = require('socket.io-client');

process.env.NODE_ENV = 'test';
process.env.REQUIRE_AUTH = 'false';

const { createApp } = require('../src/app');
const { PresenceStore } = require('../src/socket/presence');
const { createSocketServer } = require('../src/socket');

function startTestServer() {
  return new Promise((resolve) => {
    const presence = new PresenceStore();
    const app = createApp({ presence });
    const httpServer = http.createServer(app);
    const io = createSocketServer(httpServer, presence);

    httpServer.listen(0, '127.0.0.1', () => {
      const { port } = httpServer.address();
      resolve({
        baseUrl: `http://127.0.0.1:${port}`,
        httpServer,
        io,
        presence,
      });
    });
  });
}

function connectClient(baseUrl) {
  return new Promise((resolve, reject) => {
    const socket = createClient(baseUrl, {
      transports: ['websocket'],
      forceNew: true,
    });
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', reject);
  });
}

test('HTTP endpoints: health, 404, and presence status', async (t) => {
  const srv = await startTestServer();
  t.after(() => new Promise((res) => srv.io.close(() => srv.httpServer.close(res))));

  const healthRes = await fetch(`${srv.baseUrl}/health`);
  assert.equal(healthRes.status, 200);
  const healthJson = await healthRes.json();
  assert.equal(healthJson.ok, true);
  assert.equal(healthJson.service, 'voxrelay-server');
  assert.equal(healthJson.onlineUsers, 0);

  const apiHealthRes = await fetch(`${srv.baseUrl}/api/health`);
  assert.equal(apiHealthRes.status, 200);

  const missingRes = await fetch(`${srv.baseUrl}/api/does-not-exist`);
  assert.equal(missingRes.status, 404);
  const missingJson = await missingRes.json();
  assert.equal(missingJson.ok, false);

  const statusRes = await fetch(`${srv.baseUrl}/api/users/alice/status`);
  assert.equal(statusRes.status, 200);
  const statusJson = await statusRes.json();
  assert.deepEqual(statusJson, { ok: true, uid: 'alice', online: false });
});

test('Socket.IO: join-call, ping-check, private signal relay, and no broadcast leak', async (t) => {
  const srv = await startTestServer();
  t.after(() => new Promise((res) => srv.io.close(() => srv.httpServer.close(res))));

  const alice = await connectClient(srv.baseUrl);
  const bob = await connectClient(srv.baseUrl);
  const charlie = await connectClient(srv.baseUrl);

  t.after(() => {
    alice.disconnect();
    bob.disconnect();
    charlie.disconnect();
  });

  // Register Alice and Bob
  alice.emit('join-call', 'uid-alice');
  bob.emit('join-call', 'uid-bob');
  charlie.emit('join-call', 'uid-charlie');

  // Wait briefly for room joins
  await new Promise((r) => setTimeout(r, 80));

  const onlineRes = await fetch(`${srv.baseUrl}/api/users/online`);
  const onlineJson = await onlineRes.json();
  assert.equal(onlineJson.count, 3);
  assert.ok(onlineJson.users.includes('uid-alice'));
  assert.ok(onlineJson.users.includes('uid-bob'));

  // Heartbeat check
  const pongPromise = new Promise((resolve) => alice.once('pong-check', resolve));
  alice.emit('ping-check');
  const pong = await pongPromise;
  assert.equal(typeof pong.time, 'number');

  // Private signal: Alice -> Bob (Charlie must NOT receive it)
  let charlieReceived = false;
  charlie.on('signal', () => {
    charlieReceived = true;
  });

  const bobSignalPromise = new Promise((resolve) => bob.once('signal', resolve));
  alice.emit('signal', {
    to: 'uid-bob',
    from: 'uid-alice',
    type: 'offer',
    payload: 'encrypted-sdp',
    encrypted: true,
  });

  const received = await bobSignalPromise;
  assert.equal(received.to, 'uid-bob');
  assert.equal(received.from, 'uid-alice');
  assert.equal(received.type, 'offer');
  assert.equal(received.payload, 'encrypted-sdp');

  await new Promise((r) => setTimeout(r, 50));
  assert.equal(charlieReceived, false);

  // Offline target returns signal:error instead of broadcasting
  const errPromise = new Promise((resolve) => alice.once('signal:error', resolve));
  alice.emit('signal', {
    to: 'uid-offline-user',
    from: 'uid-alice',
    type: 'offer',
    payload: 'x',
  });
  const err = await errPromise;
  assert.equal(err.code, 'TARGET_OFFLINE');
  assert.equal(err.to, 'uid-offline-user');
  assert.equal(charlieReceived, false);
});
