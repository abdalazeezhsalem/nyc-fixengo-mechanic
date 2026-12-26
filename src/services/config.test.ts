import test from 'node:test';
import assert from 'node:assert/strict';
import { API_ENDPOINTS, resolveApiConfig } from './config';

test('development builds default to localhost and support mock mode', () => {
  const defaultDev = resolveApiConfig({ PROD: false });
  assert.deepEqual(defaultDev, {
    apiBaseUrl: 'http://127.0.0.1:8000/api',
    useMockApi: false,
  });

  const mockDev = resolveApiConfig({
    PROD: false,
    VITE_USE_MOCK_API: 'true',
  });
  assert.deepEqual(mockDev, {
    apiBaseUrl: 'http://127.0.0.1:8000/api',
    useMockApi: true,
  });

  const customDev = resolveApiConfig({
    PROD: false,
    VITE_API_BASE_URL: 'http://localhost:8000/api/',
    VITE_USE_MOCK_API: 'false',
  });
  assert.deepEqual(customDev, {
    apiBaseUrl: 'http://localhost:8000/api',
    useMockApi: false,
  });
});

test('production build accepts an explicit HTTPS API URL and strips trailing slashes', () => {
  const config = resolveApiConfig({
    PROD: true,
    VITE_API_BASE_URL: 'https://api.fixngo.com/api///',
    VITE_USE_MOCK_API: 'false',
  });

  assert.deepEqual(config, {
    apiBaseUrl: 'https://api.fixngo.com/api',
    useMockApi: false,
  });
});

test('production build fails when VITE_API_BASE_URL is missing or blank', () => {
  for (const value of [undefined, '', '   ']) {
    assert.throws(
      () => resolveApiConfig({ PROD: true, VITE_API_BASE_URL: value }),
      /VITE_API_BASE_URL must be explicitly set/
    );
  }
});

test('production build rejects localhost, loopback, and development-only hosts', () => {
  const disallowed = [
    'https://localhost:8000/api',
    'https://127.0.0.1:8000/api',
    'https://127.0.0.2/api',
    'https://[::1]:8000/api',
    'https://0.0.0.0:8000/api',
    'https://api.localhost/api',
    'https://backend.local/api',
    'https://api.example/api',
    'https://api.test/api',
  ];

  for (const url of disallowed) {
    assert.throws(
      () => resolveApiConfig({ PROD: true, VITE_API_BASE_URL: url }),
      (err: unknown) => {
        assert.ok(err instanceof Error);
        assert.match(err.message, /must not point to localhost or a development-only host/);
        assert.equal(err.message.includes(url), false);
        return true;
      }
    );
  }
});

test('production build rejects non-HTTPS URLs', () => {
  const url = 'http://api.fixngo.com/api';
  assert.throws(
    () => resolveApiConfig({ PROD: true, VITE_API_BASE_URL: url }),
    (err: unknown) => {
      assert.ok(err instanceof Error);
      assert.match(err.message, /must use HTTPS/);
      assert.equal(err.message.includes(url), false);
      return true;
    }
  );
});

test('invalid URL formats, schemes, and embedded credentials fail safely without echoing values', () => {
  const invalidUrls = [
    { value: '/api', expected: /valid absolute URL/ },
    { value: 'not-a-url', expected: /valid absolute URL/ },
    { value: 'ftp://api.fixngo.com/api', expected: /http:\/\/ or https:\/\// },
    { value: 'https://user:secret-pass@api.fixngo.com/api', expected: /embedded credentials/ },
  ];

  for (const { value, expected } of invalidUrls) {
    assert.throws(
      () => resolveApiConfig({ PROD: true, VITE_API_BASE_URL: value }),
      (err: unknown) => {
        assert.ok(err instanceof Error);
        assert.match(err.message, expected);
        assert.equal(err.message.includes(value), false);
        assert.equal(err.message.includes('secret-pass'), false);
        return true;
      }
    );
  }
});

test('production build rejects VITE_USE_MOCK_API=true', () => {
  for (const flag of ['true', 'TRUE', ' true ']) {
    assert.throws(
      () =>
        resolveApiConfig({
          PROD: true,
          VITE_API_BASE_URL: 'https://api.fixngo.com/api',
          VITE_USE_MOCK_API: flag,
        }),
      /VITE_USE_MOCK_API must not be enabled/
    );
  }
});

test('preserves auth logout and existing API endpoints', () => {
  assert.equal(API_ENDPOINTS.authLogout, '/auth/logout/');
  assert.equal(API_ENDPOINTS.authRefresh, '/auth/token/refresh/');
  assert.equal(API_ENDPOINTS.authToken, '/auth/token/');
});
