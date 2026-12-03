export type DesktopPlatform = 'macos-arm64' | 'macos-x64' | 'windows-x64';

export interface DesktopReleaseAssetDto {
  platform: DesktopPlatform;
  name: string;
  sizeBytes: number;
  downloadUrl: string;
}

export interface DesktopReleaseItemDto {
  version: string;
  tag: string;
  isLatest: boolean;
  publishedAt: string | null;
  releaseNotes: string;
  highlights: string[];
  downloads: {
    macosArm64: DesktopReleaseAssetDto | null;
    macosX64: DesktopReleaseAssetDto | null;
    windowsX64: DesktopReleaseAssetDto | null;
  };
}

export interface DesktopReleasesPayload {
  hasRelease: boolean;
  latest: DesktopReleaseItemDto | null;
  releases: DesktopReleaseItemDto[];
  totalCount: number;
}

interface InternalReleaseRecord {
  item: DesktopReleaseItemDto;
  upstreamUrls: Partial<Record<DesktopPlatform, { url: string; name: string }>>;
  allAssetUrls: Record<string, string>;
}

interface ReleaseCacheEntry {
  records: InternalReleaseRecord[];
  expiresAt: number;
}

const RELEASE_CACHE_TTL_MS = 5 * 60 * 1000; // 5 phút
const RELEASE_FALLBACK_TTL_MS = 60 * 1000; // 1 phút nếu upstream lỗi tạm thời

let releaseCache: ReleaseCacheEntry | null = null;

function getUpstreamRepo(): string {
  return (process.env.DESKTOP_GITHUB_REPO || 'peggy2402/caythuelol').trim();
}

function getUpstreamHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'LeoRank-Web/1.0',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
  }
  return headers;
}

function sanitizeReleaseNotes(rawBody: string): { text: string; highlights: string[] } {
  const lines = String(rawBody || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => {
      if (!line) return false;
      const lower = line.toLowerCase();
      // Không hiển thị bất kỳ dòng nào đề cập repo hoặc liên kết nguồn nội bộ
      if (lower.includes('github.com') || lower.includes('github actions')) {
        return false;
      }
      return true;
    });

  const highlights: string[] = [];
  for (const line of lines) {
    if (line.startsWith('- ') || line.startsWith('* ')) {
      const cleaned = line
        .replace(/^[-*]\s+/, '')
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .trim();
      if (cleaned) {
        highlights.push(cleaned);
      }
    }
  }

  const text = lines
    .filter((line) => !line.startsWith('#'))
    .map((line) =>
      line
        .replace(/^[-*]\s+/, '• ')
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1'),
    )
    .join('\n')
    .trim();

  return { text, highlights };
}

function buildPublicDownloadPath(tag: string, platform: DesktopPlatform): string {
  const params = new URLSearchParams({ tag, platform });
  return `/download/file?${params.toString()}`;
}

function parseReleaseRecords(rawReleases: unknown[]): InternalReleaseRecord[] {
  const published = rawReleases
    .filter((r: any) => r && !r.draft && String(r.tag_name || '').startsWith('desktop-v'))
    .sort((a: any, b: any) => {
      const timeA = a?.published_at ? new Date(a.published_at).getTime() : 0;
      const timeB = b?.published_at ? new Date(b.published_at).getTime() : 0;
      return timeB - timeA;
    });

  return published.map((rel: any, index: number) => {
    const rawTag = String(rel.tag_name || 'desktop-v0.1.0').trim();
    const cleanVersion = rawTag.replace(/^desktop-v/i, '').replace(/^v/i, '');
    const assets: any[] = Array.isArray(rel.assets) ? rel.assets : [];

    const pickAsset = (
      platform: DesktopPlatform,
      matcher: (lowerName: string) => boolean,
    ): { dto: DesktopReleaseAssetDto; upstreamUrl: string } | null => {
      const found = assets.find((a) => {
        const lower = String(a?.name || '').toLowerCase();
        return Boolean(a?.browser_download_url) && matcher(lower);
      });
      if (!found) return null;

      const name = String(found.name || '');
      return {
        dto: {
          platform,
          name,
          sizeBytes: Number(found.size || 0),
          downloadUrl: buildPublicDownloadPath(rawTag, platform),
        },
        upstreamUrl: String(found.browser_download_url),
      };
    };

    const macArm = pickAsset(
      'macos-arm64',
      (n) => n.endsWith('.dmg') && (n.includes('aarch64') || n.includes('arm64')),
    );
    const macIntel = pickAsset(
      'macos-x64',
      (n) => n.endsWith('.dmg') && (n.includes('x64') || n.includes('x86_64') || n.includes('intel')),
    );
    const winX64 =
      pickAsset('windows-x64', (n) => n.endsWith('.exe') && !n.endsWith('.sig')) ||
      pickAsset('windows-x64', (n) => n.endsWith('.msi') && !n.endsWith('.sig'));

    const upstreamUrls: Partial<Record<DesktopPlatform, { url: string; name: string }>> = {};
    if (macArm) upstreamUrls['macos-arm64'] = { url: macArm.upstreamUrl, name: macArm.dto.name };
    if (macIntel) upstreamUrls['macos-x64'] = { url: macIntel.upstreamUrl, name: macIntel.dto.name };
    if (winX64) upstreamUrls['windows-x64'] = { url: winX64.upstreamUrl, name: winX64.dto.name };

    const allAssetUrls: Record<string, string> = {};
    for (const a of assets) {
      const assetName = String(a?.name || '').trim();
      const assetUrl = String(a?.browser_download_url || '').trim();
      if (assetName && assetUrl) {
        allAssetUrls[assetName] = assetUrl;
      }
    }

    const { text, highlights } = sanitizeReleaseNotes(String(rel.body || ''));

    return {
      item: {
        version: cleanVersion,
        tag: rawTag,
        isLatest: index === 0,
        publishedAt: rel.published_at || null,
        releaseNotes: text,
        highlights,
        downloads: {
          macosArm64: macArm?.dto ?? null,
          macosX64: macIntel?.dto ?? null,
          windowsX64: winX64?.dto ?? null,
        },
      },
      upstreamUrls,
      allAssetUrls,
    };
  });
}

async function getCachedReleaseRecords(forceRefresh = false): Promise<InternalReleaseRecord[]> {
  const now = Date.now();
  if (!forceRefresh && releaseCache && releaseCache.expiresAt > now) {
    return releaseCache.records;
  }

  const repo = getUpstreamRepo();
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=25`, {
      headers: getUpstreamHeaders(),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      throw new Error(`Upstream release index returned HTTP ${res.status}`);
    }

    const data = await res.json();
    const records = Array.isArray(data) ? parseReleaseRecords(data) : [];

    releaseCache = {
      records,
      expiresAt: now + (records.length > 0 ? RELEASE_CACHE_TTL_MS : RELEASE_FALLBACK_TTL_MS),
    };
    return records;
  } catch {
    if (releaseCache?.records?.length) {
      return releaseCache.records;
    }
    releaseCache = {
      records: [],
      expiresAt: now + RELEASE_FALLBACK_TTL_MS,
    };
    return [];
  }
}

export async function getDesktopReleasesPayload(): Promise<DesktopReleasesPayload> {
  const records = await getCachedReleaseRecords();
  const releases = records.map((r) => r.item);
  const latest = releases[0] ?? null;

  return {
    hasRelease: Boolean(
      latest &&
        (latest.downloads.macosArm64 || latest.downloads.macosX64 || latest.downloads.windowsX64),
    ),
    latest,
    releases,
    totalCount: releases.length,
  };
}

export function isValidDesktopPlatform(value: string | null): value is DesktopPlatform {
  return value === 'macos-arm64' || value === 'macos-x64' || value === 'windows-x64';
}

export async function resolveDesktopAssetUpstream(
  tag: string,
  platform: DesktopPlatform,
): Promise<{ url: string; name: string } | null> {
  let records = await getCachedReleaseRecords();
  let match = records.find((r) => r.item.tag === tag)?.upstreamUrls[platform];

  if (!match) {
    records = await getCachedReleaseRecords(true);
    match = records.find((r) => r.item.tag === tag)?.upstreamUrls[platform];
  }

  return match ?? null;
}

export async function resolveNamedReleaseAssetUpstream(
  tag: string,
  assetName: string,
): Promise<{ url: string; name: string } | null> {
  let records = await getCachedReleaseRecords();
  let url = records.find((r) => r.item.tag === tag)?.allAssetUrls[assetName];

  if (!url) {
    records = await getCachedReleaseRecords(true);
    url = records.find((r) => r.item.tag === tag)?.allAssetUrls[assetName];
  }

  return url ? { url, name: assetName } : null;
}

export interface TauriDynamicUpdaterPayload {
  version: string;
  notes: string;
  pub_date?: string;
  url: string;
  signature: string;
}

export function compareSemver(a: string, b: string): number {
  const clean = (v: string) =>
    v
      .trim()
      .replace(/^desktop-v/i, '')
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((n) => Number.parseInt(n, 10) || 0);

  const pa = clean(a);
  const pb = clean(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i += 1) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

interface UpdaterManifestCache {
  tag: string;
  data: any;
  expiresAt: number;
}

let updaterManifestCache: UpdaterManifestCache | null = null;

export async function getSignedUpdaterPayload(
  target: string,
  arch: string,
  currentVersion: string,
  publicOrigin: string,
): Promise<TauriDynamicUpdaterPayload | null> {
  const records = await getCachedReleaseRecords();
  const latestWithManifest = records.find((r) => Boolean(r.allAssetUrls['latest.json']));
  if (!latestWithManifest) return null;

  const tag = latestWithManifest.item.tag;
  const manifestUrl = latestWithManifest.allAssetUrls['latest.json'];
  if (!manifestUrl) return null;

  const now = Date.now();
  let manifest: any = null;

  if (
    updaterManifestCache &&
    updaterManifestCache.tag === tag &&
    updaterManifestCache.expiresAt > now
  ) {
    manifest = updaterManifestCache.data;
  } else {
    try {
      const res = await fetch(manifestUrl, {
        headers: { 'User-Agent': 'LeoRank-Web/1.0' },
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return null;
      manifest = await res.json();
      updaterManifestCache = {
        tag,
        data: manifest,
        expiresAt: now + RELEASE_CACHE_TTL_MS,
      };
    } catch {
      return null;
    }
  }

  const latestVersion = String(manifest?.version || latestWithManifest.item.version).replace(
    /^v/i,
    '',
  );
  if (compareSemver(latestVersion, currentVersion) <= 0) {
    return null;
  }

  const platforms: Record<string, { url?: string; signature?: string }> = manifest?.platforms || {};
  const normalizedTarget = target.toLowerCase();
  const normalizedArch = arch.toLowerCase();
  const candidateKeys = [
    `${normalizedTarget}-${normalizedArch}`,
    normalizedTarget === 'windows' ? `${normalizedTarget}-${normalizedArch}-nsis` : '',
    normalizedTarget === 'windows' ? `${normalizedTarget}-${normalizedArch}-msi` : '',
  ].filter(Boolean);

  let selected: { url?: string; signature?: string } | undefined;
  for (const key of candidateKeys) {
    if (platforms[key]?.url && platforms[key]?.signature) {
      selected = platforms[key];
      break;
    }
  }

  if (!selected?.url || !selected?.signature) {
    return null;
  }

  // Lấy tên tệp artifact từ manifest để định tuyến qua cổng chính thức leorank.site
  let assetFileName = '';
  try {
    const parsedUrl = new URL(selected.url);
    assetFileName = decodeURIComponent(parsedUrl.pathname.split('/').pop() || '');
  } catch {
    return null;
  }

  if (!assetFileName || !latestWithManifest.allAssetUrls[assetFileName]) {
    return null;
  }

  const origin = publicOrigin.replace(/\/+$/, '');
  const proxiedUrl = `${origin}/download/updater-asset?tag=${encodeURIComponent(tag)}&asset=${encodeURIComponent(assetFileName)}`;
  const { text: cleanNotes } = sanitizeReleaseNotes(
    String(manifest?.notes || latestWithManifest.item.releaseNotes || ''),
  );

  return {
    version: latestVersion,
    notes: cleanNotes || `Bản cập nhật LeoRank Desktop v${latestVersion}.`,
    pub_date: manifest?.pub_date || latestWithManifest.item.publishedAt || undefined,
    url: proxiedUrl,
    signature: selected.signature,
  };
}
