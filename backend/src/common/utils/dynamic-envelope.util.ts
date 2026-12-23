import * as crypto from 'crypto';

const ENVELOPE_PEPPER = 'LR_TFT_META_V2';

function deriveSeed(seedInput: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seedInput.length; i++) {
    hash ^= seedInput.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0 || 1;
}

/**
 * Mã hóa payload JSON thành object chỉ chứa các key động ngẫu nhiên theo từng request.
 * Chuỗi cipher được XOR-stream theo salt + timestamp rồi encode Base64URL.
 */
export function encodeDynamicEnvelope(
  payload: unknown,
): Record<string, string | number> {
  const salt = crypto.randomBytes(6).toString('hex'); // 12 hex chars
  const ts = Date.now();
  const raw = Buffer.from(JSON.stringify(payload ?? null), 'utf8');
  let state = deriveSeed(`${salt}:${ts}:${ENVELOPE_PEPPER}`);
  const out = Buffer.allocUnsafe(raw.length);

  for (let i = 0; i < raw.length; i++) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    out[i] = raw[i] ^ ((state >>> 0) & 0xff);
  }

  const cipher = out
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');

  const makeKey = () => 'k' + crypto.randomBytes(3).toString('hex');
  const kSalt = makeKey();
  let kTs = makeKey();
  while (kTs === kSalt) kTs = makeKey();
  let kCipher = makeKey();
  while (kCipher === kSalt || kCipher === kTs) kCipher = makeKey();

  return {
    [kSalt]: salt,
    [kTs]: ts,
    [kCipher]: cipher,
  };
}
