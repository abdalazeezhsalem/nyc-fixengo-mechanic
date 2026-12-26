import test from 'node:test';
import assert from 'node:assert/strict';
import { API_ENDPOINTS } from './config';
import { performLogout } from './authService';

test('logout sends refresh token and bearer header then clears both tokens on success', async () => {
  const events: string[] = [];
  let access: string | null = 'access-token-value';
  let refresh: string | null = 'refresh-token-value';
  let capturedUrl = '';
  let capturedBody: unknown;
  let capturedHeaders: Record<string, string> | undefined;

  await performLogout({
    useMockApi: false,
    getAccess: () => {
      events.push('getAccess');
      return access;
    },
    getRefresh: () => {
      events.push('getRefresh');
      return refresh;
    },
    post: async (url, body, config) => {
      events.push('post');
      capturedUrl = url;
      capturedBody = body;
      capturedHeaders = config?.headers;
    },
    clear: () => {
      events.push('clear');
      access = null;
      refresh = null;
    },
  });

  assert.equal(capturedUrl, API_ENDPOINTS.authLogout);
  assert.deepEqual(capturedBody, { refresh: 'refresh-token-value' });
  assert.deepEqual(capturedHeaders, { Authorization: 'Bearer access-token-value' });
  assert.equal(access, null);
  assert.equal(refresh, null);
  assert.deepEqual(events, ['getAccess', 'getRefresh', 'post', 'clear']);
});

test('logout clears both tokens even when the server request fails', async () => {
  let access: string | null = 'expired-access-token';
  let refresh: string | null = 'refresh-token-value';
  let clearCount = 0;

  await assert.doesNotReject(async () => {
    await performLogout({
      useMockApi: false,
      getAccess: () => access,
      getRefresh: () => refresh,
      post: async () => {
        throw new Error('Network error');
      },
      clear: () => {
        clearCount += 1;
        access = null;
        refresh = null;
      },
    });
  });

  assert.equal(clearCount, 1);
  assert.equal(access, null);
  assert.equal(refresh, null);
});

test('logout clears local tokens without calling the server when no refresh token exists', async () => {
  let access: string | null = 'orphan-access-token';
  let refresh: string | null = null;
  let postCount = 0;
  let clearCount = 0;

  await performLogout({
    useMockApi: false,
    getAccess: () => access,
    getRefresh: () => refresh,
    post: async () => {
      postCount += 1;
    },
    clear: () => {
      clearCount += 1;
      access = null;
      refresh = null;
    },
  });

  assert.equal(postCount, 0);
  assert.equal(clearCount, 1);
  assert.equal(access, null);
  assert.equal(refresh, null);
});

test('concurrent logout calls share one in-flight server request and clear once', async () => {
  let postCount = 0;
  let clearCount = 0;
  let releasePost!: () => void;
  let markStarted!: () => void;
  const postStarted = new Promise<void>((resolve) => {
    markStarted = resolve;
  });

  const first = performLogout({
    useMockApi: false,
    getAccess: () => 'access-123',
    getRefresh: () => 'refresh-123',
    post: () =>
      new Promise<void>((resolve) => {
        postCount += 1;
        releasePost = resolve;
        markStarted();
      }),
    clear: () => {
      clearCount += 1;
    },
  });

  const second = performLogout({
    useMockApi: false,
    getAccess: () => 'access-123',
    getRefresh: () => 'refresh-123',
    post: async () => {
      postCount += 1;
    },
    clear: () => {
      clearCount += 1;
    },
  });

  try {
    await postStarted;
    assert.equal(postCount, 1);
  } finally {
    releasePost();
    await Promise.all([first, second]);
  }

  assert.equal(postCount, 1);
  assert.equal(clearCount, 1);
});

test('logout skips the server request in mock API mode and still clears tokens', async () => {
  let postCount = 0;
  let clearCount = 0;

  await performLogout({
    useMockApi: true,
    getAccess: () => 'mock-access',
    getRefresh: () => 'mock-refresh',
    post: async () => {
      postCount += 1;
    },
    clear: () => {
      clearCount += 1;
    },
  });

  assert.equal(postCount, 0);
  assert.equal(clearCount, 1);
});
