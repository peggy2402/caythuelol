import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ApiClient } from '@/core/api/client';
import { AppError } from '@/core/errors';

describe('core/api/client — ApiClient & interceptors', () => {
  it('injects Bearer token on authenticated requests and omits it when auth is false', async () => {
    const capturedHeaders: Record<string, string>[] = [];

    const mockFetch: typeof fetch = async (_input, init) => {
      capturedHeaders.push((init?.headers as Record<string, string>) ?? {});
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    };

    const client = new ApiClient({
      baseUrl: 'https://www.leorankgg.vn',
      timeoutMs: 5000,
      getToken: async () => 'jwt-secret-token',
      fetchImpl: mockFetch,
    });

    await client.get('/orders');
    await client.post('/auth/login', { identifier: 'u', password: 'p' }, { auth: false });

    assert.equal(capturedHeaders[0].Authorization, 'Bearer jwt-secret-token');
    assert.equal(capturedHeaders[1].Authorization, undefined);
  });

  it('triggers unauthorized handler and throws AppError on HTTP 401', async () => {
    let unauthorizedCalls = 0;

    const mockFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ message: 'Token expired' }), { status: 401 });

    const client = new ApiClient({
      baseUrl: 'https://www.leorankgg.vn',
      timeoutMs: 5000,
      getToken: async () => 'expired-jwt',
      fetchImpl: mockFetch,
    });
    client.setUnauthorizedHandler(() => {
      unauthorizedCalls += 1;
    });

    await assert.rejects(
      () => client.get('/user/profile'),
      (err: unknown) => {
        if (!(err instanceof AppError)) return false;
        assert.equal(err.status, 401);
        assert.equal(err.code, 'UNAUTHORIZED');
        assert.equal(err.isAuthError, true);
        assert.equal(err.message, 'Token expired');
        return true;
      }
    );

    assert.equal(unauthorizedCalls, 1);
  });

  it('normalizes network failures into AppError NETWORK_ERROR', async () => {
    const mockFetch: typeof fetch = async () => {
      throw new TypeError('Network request failed');
    };

    const client = new ApiClient({
      baseUrl: 'https://www.leorankgg.vn',
      timeoutMs: 5000,
      getToken: async () => null,
      fetchImpl: mockFetch,
    });

    await assert.rejects(
      () => client.get('/orders'),
      (err: unknown) => {
        if (!(err instanceof AppError)) return false;
        assert.equal(err.code, 'NETWORK_ERROR');
        assert.equal(err.isNetworkError, true);
        return true;
      }
    );
  });

  it('invokes fetch without binding `this` to ApiClient (prevents Chrome Illegal invocation on Web)', async () => {
    const strictBrowserFetch = async function (this: unknown) {
      if (this !== undefined && this !== globalThis) {
        throw new TypeError("Failed to execute 'fetch' on 'Window': Illegal invocation");
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    } as typeof fetch;

    const client = new ApiClient({
      baseUrl: 'https://www.leorankgg.vn',
      timeoutMs: 5000,
      getToken: async () => null,
      fetchImpl: strictBrowserFetch,
    });

    const data = await client.get<{ ok: boolean }>('/health', { auth: false });
    assert.equal(data.ok, true);
  });
});
