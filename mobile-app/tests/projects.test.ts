import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { fetchProjects, ProjectsRequestError } from '../src/services/api/projects';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('fetches and parses the backend projects envelope without exposing response-only fields', async () => {
  globalThis.fetch = (async () => new Response(JSON.stringify({ projects: [
    { projectId: 'project-real-123', appName: 'Operations', createdAt: '2026-10-01T00:00:00.000Z', apiKey: 'must-not-be-retained' },
    { projectId: '', appName: 'Invalid', createdAt: '2026-10-01T00:00:00.000Z' }
  ] }), { status: 200, headers: { 'content-type': 'application/json' } })) as typeof fetch;

  const projects = await fetchProjects('test-token');
  assert.deepEqual(projects, [{ projectId: 'project-real-123', appName: 'Operations', createdAt: '2026-10-01T00:00:00.000Z' }]);
});

test('returns an empty list for a valid empty backend response', async () => {
  globalThis.fetch = (async () => new Response(JSON.stringify({ projects: [] }), { status: 200 })) as typeof fetch;
  assert.deepEqual(await fetchProjects('test-token'), []);
});

test('refreshes the Clerk token once after HTTP 401', async () => {
  let requests = 0;
  let refreshed = false;
  globalThis.fetch = (async () => {
    requests += 1;
    return requests === 1
      ? new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })
      : new Response(JSON.stringify({ projects: [] }), { status: 200 });
  }) as typeof fetch;

  const projects = await fetchProjects(async (options) => {
    if (options?.skipCache) refreshed = true;
    return options?.skipCache ? 'fresh-test-token' : 'cached-test-token';
  });
  assert.deepEqual(projects, []);
  assert.equal(requests, 2);
  assert.equal(refreshed, true);
});

test('classifies an expired session after refresh as a session error', async () => {
  globalThis.fetch = (async () => new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 })) as typeof fetch;
  await assert.rejects(
    fetchProjects(async (options) => options?.skipCache ? 'refreshed-test-token' : 'cached-test-token'),
    (error: unknown) => error instanceof ProjectsRequestError && error.kind === 'session-expired' && error.status === 401
  );
});

test('classifies forbidden and missing endpoint responses', async (t) => {
  for (const [status, kind] of [[403, 'forbidden'], [404, 'not-found'], [500, 'server']] as const) {
    await t.test(`HTTP ${status}`, async () => {
      globalThis.fetch = (async () => new Response(JSON.stringify({ error: 'Request rejected' }), { status })) as typeof fetch;
      await assert.rejects(
        fetchProjects('test-token'),
        (error: unknown) => error instanceof ProjectsRequestError && error.kind === kind && error.status === status
      );
    });
  }
});

test('times out a stalled HTTP request', async () => {
  globalThis.fetch = ((_input: RequestInfo | URL, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(new Error('request aborted')), { once: true });
  })) as typeof fetch;

  await assert.rejects(
    fetchProjects('test-token', { requestTimeoutMs: 10 }),
    (error: unknown) => error instanceof ProjectsRequestError && error.kind === 'timeout'
  );
});

test('times out stalled Clerk token retrieval', async () => {
  await assert.rejects(
    fetchProjects(() => new Promise<string>(() => undefined), { tokenTimeoutMs: 10 }),
    (error: unknown) => error instanceof ProjectsRequestError && error.kind === 'timeout'
  );
});
