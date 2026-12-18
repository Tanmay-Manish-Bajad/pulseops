import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';

let server;
let baseUrl;

test.before(async () => {
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/health returns 200 and service status', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.ok(['disconnected', 'connected', 'connecting', 'disconnecting'].includes(body.dbState));
});

test('Unknown route returns structured 404 JSON error', async () => {
  const res = await fetch(`${baseUrl}/api/does-not-exist`);
  assert.equal(res.status, 404);
  const body = await res.json();
  assert.match(body.error, /Route not found/);
});

test('Invalid ObjectId on service, incident, and serviceId query returns 400', async () => {
  const [svcRes, incRes, noteRes, queryRes] = await Promise.all([
    fetch(`${baseUrl}/api/services/not-valid-id`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{}' }),
    fetch(`${baseUrl}/api/incidents/bad-id`, { method: 'DELETE' }),
    fetch(`${baseUrl}/api/incidents/bad-id/notes`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"note":"hi"}' }),
    fetch(`${baseUrl}/api/incidents?serviceId=bad-id`),
  ]);

  assert.equal(svcRes.status, 400);
  assert.equal(incRes.status, 400);
  assert.equal(noteRes.status, 400);
  assert.equal(queryRes.status, 400);

  const svcBody = await svcRes.json();
  const queryBody = await queryRes.json();
  assert.match(svcBody.error, /not a valid ObjectId/);
  assert.match(queryBody.error, /not a valid ObjectId/);
});

test('POST /api/incidents/:id/notes rejects empty timeline note with 400', async () => {
  const validObjectId = '507f1f77bcf86cd799439011';
  const res = await fetch(`${baseUrl}/api/incidents/${validObjectId}/notes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ note: '   ' }),
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.match(body.error, /cannot be empty/i);
});
