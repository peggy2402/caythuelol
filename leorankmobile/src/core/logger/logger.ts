import { env } from '../config/env';

const SENSITIVE_KEY_PATTERN = /(token|password|secret|authorization|verifier|cookie)/i;

function sanitizeMeta(meta?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!meta) return undefined;
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(meta)) {
    cleaned[key] = SENSITIVE_KEY_PATTERN.test(key) ? '[REDACTED]' : value;
  }
  return cleaned;
}

export const logger = {
  debug(scope: string, message: string, meta?: Record<string, unknown>): void {
    if (!env.isDev) return;
    const safe = sanitizeMeta(meta);
    if (safe) {
      console.debug(`[LeoRank:${scope}] ${message}`, safe);
    } else {
      console.debug(`[LeoRank:${scope}] ${message}`);
    }
  },

  info(scope: string, message: string, meta?: Record<string, unknown>): void {
    if (!env.isDev) return;
    const safe = sanitizeMeta(meta);
    if (safe) {
      console.info(`[LeoRank:${scope}] ${message}`, safe);
    } else {
      console.info(`[LeoRank:${scope}] ${message}`);
    }
  },

  warn(scope: string, message: string, meta?: Record<string, unknown>): void {
    const safe = sanitizeMeta(meta);
    if (safe) {
      console.warn(`[LeoRank:${scope}] ${message}`, safe);
    } else {
      console.warn(`[LeoRank:${scope}] ${message}`);
    }
  },

  error(scope: string, message: string, error?: unknown, meta?: Record<string, unknown>): void {
    const safe = sanitizeMeta(meta);
    const errText = error instanceof Error ? error.message : error ? String(error) : undefined;
    console.error(`[LeoRank:${scope}] ${message}`, {
      ...(safe || {}),
      ...(errText ? { error: errText } : {}),
    });
  },
};
