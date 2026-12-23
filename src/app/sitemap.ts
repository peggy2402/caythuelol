import { MetadataRoute } from 'next';
import { GAMES_CATALOG } from '@/lib/games';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.leorankgg.vn').replace(/\/+$/, '');
  const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'https://api.leorankgg.vn').replace(/\/+$/, '');
  const now = new Date();

  // 1. Các trang tĩnh công khai quan trọng nhất cho SEO
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/services`, lastModified: now, changeFrequency: 'daily', priority: 0.95 },
    { url: `${baseUrl}/boosters`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/blogs`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/tft/comps`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/vip`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/download`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/boosters/apply`, lastModified: now, changeFrequency: 'monthly', priority: 0.75 },
    { url: `${baseUrl}/help`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
  ];

  // 2. Trang danh mục từng tựa game (/services/[game]) & từng dịch vụ (/services/[game]/[service])
  const activeGames = GAMES_CATALOG.filter((g) => g.active !== false);
  const gameHubRoutes: MetadataRoute.Sitemap = activeGames.map((game) => ({
    url: `${baseUrl}/services/${game.id}`,
    lastModified: now,
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  const serviceUrlSet = new Set<string>();
  const serviceRoutes: MetadataRoute.Sitemap = [];
  const addServiceUrl = (gameId: string, serviceId: string) => {
    const url = `${baseUrl}/services/${gameId}/${serviceId}`;
    if (!serviceUrlSet.has(url)) {
      serviceUrlSet.add(url);
      serviceRoutes.push({
        url,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.85,
      });
    }
  };

  // Tự động lấy toàn bộ dịch vụ từ danh mục game đang bật
  for (const game of activeGames) {
    for (const svc of game.defaultServices || []) {
      if (svc.slug) addServiceUrl(game.id, svc.slug);
    }
  }

  // Đảm bảo phủ đủ các từ khóa dịch vụ SEO trọng điểm (LOL, Valorant, AoV, TFT, Wild Rift, FC Online)
  const coreGameServices = [
    { game: 'aov', service: 'rank-boost' },
    { game: 'aov', service: 'star-boost' },
    { game: 'aov', service: 'net-wins' },
    { game: 'aov', service: 'placements' },
    { game: 'lol', service: 'rank-boost' },
    { game: 'lol', service: 'net-wins' },
    { game: 'lol', service: 'placements' },
    { game: 'lol', service: 'promotion' },
    { game: 'lol', service: 'leveling' },
    { game: 'lol', service: 'coaching' },
    { game: 'lol', service: 'champion-mastery' },
    { game: 'lol', service: 'arena' },
    { game: 'valorant', service: 'rank-boost' },
    { game: 'valorant', service: 'net-wins' },
    { game: 'valorant', service: 'placements' },
    { game: 'valorant', service: 'coaching' },
    { game: 'tft', service: 'rank-boost' },
    { game: 'tft', service: 'net-wins' },
    { game: 'wildrift', service: 'rank-boost' },
    { game: 'wildrift', service: 'net-wins' },
    { game: 'fconline', service: 'rank-boost' },
    { game: 'cs2', service: 'rank-boost' },
    { game: 'dota2', service: 'rank-boost' },
  ];
  for (const item of coreGameServices) {
    addServiceUrl(item.game, item.service);
  }

  // 3. Fetch song song danh sách Booster (/b/[username]) và Bài viết Blog (/blogs/[slug])
  let boosterRoutes: MetadataRoute.Sitemap = [];
  let blogRoutes: MetadataRoute.Sitemap = [];

  const [boostersResult, blogsResult] = await Promise.allSettled([
    fetch(`${apiBase}/api/boosters?limit=100`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(4000),
    }),
    fetch(`${apiBase}/api/blogs?page=1&limit=100`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(4000),
    }),
  ]);

  if (boostersResult.status === 'fulfilled' && boostersResult.value.ok) {
    try {
      const data = await boostersResult.value.json();
      const boosters = data.boosters || [];
      boosterRoutes = boosters
        .filter((b: any) => b?.username)
        .map((b: any) => ({
          url: `${baseUrl}/b/${encodeURIComponent(b.username)}`,
          lastModified: b.updatedAt ? new Date(b.updatedAt) : now,
          changeFrequency: 'daily' as const,
          priority: 0.75,
        }));
    } catch {
      // Bỏ qua nếu payload không hợp lệ
    }
  }

  if (blogsResult.status === 'fulfilled' && blogsResult.value.ok) {
    try {
      const data = await blogsResult.value.json();
      const posts = data.blogs || [];
      blogRoutes = posts
        .filter((p: any) => p?.slug)
        .map((p: any) => ({
          url: `${baseUrl}/blogs/${encodeURIComponent(p.slug)}`,
          lastModified: p.updatedAt ? new Date(p.updatedAt) : p.createdAt ? new Date(p.createdAt) : now,
          changeFrequency: 'weekly' as const,
          priority: 0.85,
        }));
    } catch {
      // Bỏ qua nếu payload không hợp lệ
    }
  }

  return [...staticRoutes, ...gameHubRoutes, ...serviceRoutes, ...blogRoutes, ...boosterRoutes];
}
