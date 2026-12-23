const ENVELOPE_PEPPER = 'LR_TFT_META_V2';

function deriveSeed(seedInput: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seedInput.length; i++) {
    hash ^= seedInput.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0 || 1;
}

export function isDynamicEnvelope(rawBody: unknown): boolean {
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return false;
  }
  const entries = Object.entries(rawBody as Record<string, unknown>);
  if (entries.length !== 3) return false;
  if (!entries.every(([k]) => /^k[0-9a-f]{6}$/.test(k))) return false;

  const vals = entries.map(([, v]) => v);
  const hasTs = vals.some((v) => typeof v === 'number');
  const hasSalt = vals.some(
    (v) => typeof v === 'string' && /^[0-9a-f]{12}$/.test(v),
  );
  const hasCipher = vals.some(
    (v) => typeof v === 'string' && !/^[0-9a-f]{12}$/.test(v),
  );
  return hasTs && hasSalt && hasCipher;
}

function decodeBase64UrlToBytes(b64Url: string): Uint8Array {
  const b64 = b64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);

  if (typeof atob === 'function') {
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  return new Uint8Array(Buffer.from(padded, 'base64'));
}

export function decodeDynamicEnvelope<T = any>(rawBody: unknown): T | null {
  if (!rawBody || typeof rawBody !== 'object') return null;
  if (!isDynamicEnvelope(rawBody)) return rawBody as T;

  const vals = Object.values(rawBody as Record<string, unknown>);
  const ts = vals.find((v): v is number => typeof v === 'number');
  const salt = vals.find(
    (v): v is string => typeof v === 'string' && /^[0-9a-f]{12}$/.test(v),
  );
  const cipher = vals
    .filter((v): v is string => typeof v === 'string' && v !== salt)
    .sort((a, b) => b.length - a.length)[0];

  if (!ts || !salt || !cipher) return null;

  const bytes = decodeBase64UrlToBytes(cipher);
  let state = deriveSeed(`${salt}:${ts}:${ENVELOPE_PEPPER}`);

  for (let i = 0; i < bytes.length; i++) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    bytes[i] = bytes[i] ^ ((state >>> 0) & 0xff);
  }

  return JSON.parse(new TextDecoder('utf-8').decode(bytes)) as T;
}
