import type { ApiRequestContext } from '../types/api.types';

export type TokenProvider = () => Promise<string | null>;
export type UnauthorizedHandler = () => void | Promise<void>;

export function createAuthInterceptor(getToken: TokenProvider) {
  return async function attachAuthHeader(context: ApiRequestContext): Promise<ApiRequestContext> {
    if (!context.auth) return context;
    const token = await getToken();
    if (!token) return context;

    return {
      ...context,
      headers: {
        ...context.headers,
        Authorization: `Bearer ${token}`,
      },
    };
  };
}
