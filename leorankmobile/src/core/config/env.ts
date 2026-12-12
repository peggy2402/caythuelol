export type AppEnvironment = 'development' | 'staging' | 'production';

export interface AppEnvConfig {
  appEnv: AppEnvironment;
  siteUrl: string;
  socketUrl: string;
  apiTimeoutMs: number;
  appVersion: string;
  isDev: boolean;
}

const DEFAULT_SITE_URL = 'https://www.leorankgg.vn';
const DEFAULT_SOCKET_URL = 'https://api.leorankgg.vn';
const DEFAULT_API_TIMEOUT_MS = 15_000;
const MIN_API_TIMEOUT_MS = 3_000;
const MAX_API_TIMEOUT_MS = 60_000;

export interface RawEnvInput {
  appEnv?: string;
  siteUrl?: string;
  socketUrl?: string;
  apiTimeoutMs?: string | number;
  appVersion?: string;
  isDev?: boolean;
}

function normalizeUrl(raw: string | undefined, fallback: string, label: string): string {
  const candidate = (raw || fallback).trim().replace(/\/+$/, '');
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error(`${label} must use http or https protocol`);
    }
    return candidate;
  } catch {
    return fallback;
  }
}

function parseAppEnv(raw: string | undefined, isDev: boolean): AppEnvironment {
  const normalized = (raw || '').trim().toLowerCase();
  if (normalized === 'development' || normalized === 'staging' || normalized === 'production') {
    return normalized;
  }
  return isDev ? 'development' : 'production';
}

function parseTimeoutMs(raw: string | number | undefined): number {
  const numeric = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(numeric)) return DEFAULT_API_TIMEOUT_MS;
  return Math.min(MAX_API_TIMEOUT_MS, Math.max(MIN_API_TIMEOUT_MS, Math.round(numeric)));
}

/**
 * Pure, testable environment builder & validator.
 * Rejects malformed URLs safely and enforces timeout bounds without exposing secrets.
 */
export function buildEnvConfig(input: RawEnvInput): AppEnvConfig {
  const isDev = Boolean(input.isDev);
  const appEnv = parseAppEnv(input.appEnv, isDev);
  const siteUrl = normalizeUrl(input.siteUrl, DEFAULT_SITE_URL, 'EXPO_PUBLIC_SITE_URL');
  const socketUrl = normalizeUrl(input.socketUrl, DEFAULT_SOCKET_URL, 'EXPO_PUBLIC_SOCKET_URL');
  const apiTimeoutMs = parseTimeoutMs(input.apiTimeoutMs);
  const appVersion = (input.appVersion || '0.1.0').trim() || '0.1.0';

  return {
    appEnv,
    siteUrl,
    socketUrl,
    apiTimeoutMs,
    appVersion,
    isDev,
  };
}

function readExpoExtra(): { siteUrl?: string; version?: string } {
  try {
    // Dynamic require keeps this module importable in pure Node unit tests.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Constants = require('expo-constants')?.default;
    const extra = Constants?.expoConfig?.extra as { siteUrl?: string } | undefined;
    return {
      siteUrl: extra?.siteUrl,
      version: Constants?.expoConfig?.version,
    };
  } catch {
    return {};
  }
}

const expoMeta = readExpoExtra();
const runtimeIsDev =
  typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';

export const env: AppEnvConfig = buildEnvConfig({
  appEnv: process.env.EXPO_PUBLIC_APP_ENV,
  siteUrl: process.env.EXPO_PUBLIC_SITE_URL || expoMeta.siteUrl,
  socketUrl: process.env.EXPO_PUBLIC_SOCKET_URL,
  apiTimeoutMs: process.env.EXPO_PUBLIC_API_TIMEOUT_MS,
  appVersion: expoMeta.version,
  isDev: runtimeIsDev,
});
