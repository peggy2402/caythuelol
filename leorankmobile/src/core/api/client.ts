import { env } from '../config/env';
import { AppError } from '../errors';
import { logger } from '../logger/logger';
import {
  createAuthInterceptor,
  type TokenProvider,
  type UnauthorizedHandler,
} from './interceptors/auth.interceptor';
import { normalizeHttpError, normalizeTransportError } from './interceptors/error.interceptor';
import type { ApiRequestContext, ApiRequestOptions } from './types/api.types';

export interface ApiClientConfig {
  baseUrl: string;
  timeoutMs: number;
  getToken: TokenProvider;
  fetchImpl?: typeof fetch;
}

function normalizeApiPath(path: string): string {
  if (path.startsWith('/api/')) return path;
  if (path.startsWith('/')) return `/api${path}`;
  return `/api/${path}`;
}

function safeJsonParse(raw: string): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function buildDebugCurl(ctx: ApiRequestContext, body?: unknown): string {
  const parts = [`curl -X ${ctx.method} '${ctx.url}'`];
  for (const [k, v] of Object.entries(ctx.headers)) {
    const val =
      k.toLowerCase() === 'authorization' && v.length > 28
        ? `${v.slice(0, 20)}...${v.slice(-6)}`
        : v;
    parts.push(`-H '${k}: ${val}'`);
  }
  if (body !== undefined) {
    parts.push(`-d '${JSON.stringify(body).replace(/'/g, "'\\''")}'`);
  }
  return parts.join(' \\\n  ');
}

const defaultFetchImpl: typeof fetch = (input, init) => globalThis.fetch(input, init);

export class ApiClient {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;
  private readonly attachAuth: (ctx: ApiRequestContext) => Promise<ApiRequestContext>;
  private onUnauthorized: UnauthorizedHandler | null = null;
  private tokenRefresher: (() => Promise<string | null>) | null = null;
  private inflightRefresh: Promise<string | null> | null = null;

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
    this.timeoutMs = config.timeoutMs;
    this.fetchImpl = config.fetchImpl ?? defaultFetchImpl;
    this.attachAuth = createAuthInterceptor(config.getToken);
  }

  setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
    this.onUnauthorized = handler;
  }

  setTokenRefresher(refresher: (() => Promise<string | null>) | null): void {
    this.tokenRefresher = refresher;
  }

  private async runSingleFlightRefresh(): Promise<string | null> {
    if (!this.tokenRefresher) return null;
    if (!this.inflightRefresh) {
      this.inflightRefresh = this.tokenRefresher().finally(() => {
        this.inflightRefresh = null;
      });
    }
    return this.inflightRefresh;
  }

  async request<T = unknown>(
    path: string,
    options: ApiRequestOptions = {},
    _retriedAfterRefresh = false
  ): Promise<T> {
    const method = options.method ?? 'GET';
    const auth = options.auth ?? true;
    const timeoutMs = options.timeoutMs ?? this.timeoutMs;
    const url = `${this.baseUrl}${normalizeApiPath(path)}`;

    let context: ApiRequestContext = {
      url,
      method,
      auth,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(options.headers ?? {}),
      },
    };

    context = await this.attachAuth(context);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const externalSignal = options.signal;
    const onExternalAbort = () => controller.abort();
    if (externalSignal) {
      if (externalSignal.aborted) {
        controller.abort();
      } else {
        externalSignal.addEventListener('abort', onExternalAbort, { once: true });
      }
    }

    const startedAt = Date.now();
    try {
      const fetchFn = this.fetchImpl;
      const response = await fetchFn(context.url, {
        method: context.method,
        headers: context.headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });

      const rawText = await response.text();
      const payload = safeJsonParse(rawText);
      const durationMs = Date.now() - startedAt;

      if (env.isDev) {
        const preview = rawText.length > 400 ? `${rawText.slice(0, 400)}...` : rawText;
        const logFn = response.ok ? logger.info : logger.warn;
        logFn(
          'HTTP',
          `${context.method} ${context.url} -> ${response.status} (${durationMs}ms)\n${buildDebugCurl(context, options.body)}\nResponse: ${preview}`,
        );
      }

      if (!response.ok) {
        const appError = normalizeHttpError(payload, response.status);
        if (appError.isAuthError && auth) {
          if (!_retriedAfterRefresh && this.tokenRefresher) {
            const nextToken = await this.runSingleFlightRefresh();
            if (nextToken) {
              return this.request<T>(path, options, true);
            }
          }
          if (this.onUnauthorized) {
            logger.warn(
              'API',
              'Received 401 on authenticated request; invoking unauthorized handler',
              { path }
            );
            void this.onUnauthorized();
          }
        }
        throw appError;
      }

      return payload as T;
    } catch (err) {
      if (env.isDev && !(err instanceof AppError)) {
        logger.warn('HTTP', `${context.method} ${context.url} failed before HTTP response`, {
          error: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
        });
      }
      throw normalizeTransportError(err);
    } finally {
      clearTimeout(timeoutId);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    }
  }

  get<T = unknown>(path: string, options: Omit<ApiRequestOptions, 'method' | 'body'> = {}) {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  post<T = unknown>(
    path: string,
    body?: object,
    options: Omit<ApiRequestOptions, 'method' | 'body'> = {}
  ) {
    return this.request<T>(path, { ...options, method: 'POST', body });
  }

  put<T = unknown>(
    path: string,
    body?: object,
    options: Omit<ApiRequestOptions, 'method' | 'body'> = {}
  ) {
    return this.request<T>(path, { ...options, method: 'PUT', body });
  }

  patch<T = unknown>(
    path: string,
    body?: object,
    options: Omit<ApiRequestOptions, 'method' | 'body'> = {}
  ) {
    return this.request<T>(path, { ...options, method: 'PATCH', body });
  }

  delete<T = unknown>(path: string, options: Omit<ApiRequestOptions, 'method'> = {}) {
    return this.request<T>(path, { ...options, method: 'DELETE' });
  }
}

export function createDefaultApiClient(getToken: TokenProvider): ApiClient {
  return new ApiClient({
    baseUrl: env.siteUrl,
    timeoutMs: env.apiTimeoutMs,
    getToken,
  });
}
