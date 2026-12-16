import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Cron } from '@nestjs/schedule';
import { Model, Types } from 'mongoose';
import { IBlog } from '../../database/schemas/Blog';
import { ISystemSetting } from '../../database/schemas/SystemSetting';
import { IUser } from '../../database/schemas/User';

export interface TrendingGamingTopic {
  title: string;
  link: string;
  source: string;
  pubDate: string;
  gameTag: string;
  thumbnail: string;
}

export interface AiBlogAutoConfig {
  enabled: boolean;
  autoPublish: boolean;
  maxPostsPerDay: number;
  topics: string[];
  lastRunAt?: string | null;
  lastGeneratedTitle?: string | null;
}

const DEFAULT_AI_BLOG_CONFIG: AiBlogAutoConfig = {
  enabled: false,
  autoPublish: true,
  maxPostsPerDay: 1,
  topics: ['Liên Minh Huyền Thoại', 'Valorant', 'Liên Quân Mobile', 'ĐTCL TFT', 'Esports'],
  lastRunAt: null,
  lastGeneratedTitle: null,
};

const GAMING_THUMBNAILS: Record<string, string> = {
  LOL: '/images/games/lol-card.jpg',
  VALORANT: '/images/games/val-card.jpg',
  AOV: '/images/games/aov-card.jpg',
  TFT: '/images/games/tft-card.jpg',
  WILDRIFT: '/images/games/wildrift-card.jpg',
  CS2: '/images/games/cs2-card.jpg',
  ESPORTS: '/images/games/lol-card.jpg',
};

const FORBIDDEN_KEYWORDS = [
  'cá độ',
  'cờ bạc',
  'nhà cái',
  'tool hack',
  'hack map',
  'cheat',
  'chính trị',
  'bầu cử',
  'lừa đảo',
  'tín dụng đen',
];

@Injectable()
export class AiBlogResearchService {
  private readonly logger = new Logger(AiBlogResearchService.name);

  constructor(
    @InjectModel('Blog') private blogModel: Model<IBlog>,
    @InjectModel('SystemSetting') private settingModel: Model<ISystemSetting>,
    @InjectModel('User') private userModel: Model<IUser>,
  ) {}

  private slugify(title: string): string {
    return (
      title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/[^\w\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .slice(0, 72) +
      '-' +
      Date.now().toString().slice(-4)
    );
  }

  private detectGameTag(text: string): { gameTag: string; thumbnail: string } {
    const t = (text || '').toLowerCase();
    if (t.includes('valorant') || t.includes('vct') || t.includes('radiant')) {
      return { gameTag: 'Valorant', thumbnail: GAMING_THUMBNAILS.VALORANT };
    }
    if (t.includes('liên quân') || t.includes('aov') || t.includes('đấu trường danh vọng')) {
      return { gameTag: 'Liên Quân Mobile', thumbnail: GAMING_THUMBNAILS.AOV };
    }
    if (t.includes('đtcl') || t.includes('tft') || t.includes('đấu trường chân lý')) {
      return { gameTag: 'ĐTCL / TFT', thumbnail: GAMING_THUMBNAILS.TFT };
    }
    if (t.includes('tốc chiến') || t.includes('wild rift')) {
      return { gameTag: 'Tốc Chiến', thumbnail: GAMING_THUMBNAILS.WILDRIFT };
    }
    if (t.includes('cs2') || t.includes('counter-strike')) {
      return { gameTag: 'CS2', thumbnail: GAMING_THUMBNAILS.CS2 };
    }
    return { gameTag: 'Liên Minh Huyền Thoại', thumbnail: GAMING_THUMBNAILS.LOL };
  }

  private decodeXmlEntities(str: string): string {
    return (str || '')
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .trim();
  }

  async getAutoConfig(): Promise<AiBlogAutoConfig> {
    const doc = await this.settingModel.findOne({ key: 'ai_blog_auto_config' }).lean();
    if (doc?.value && typeof doc.value === 'object') {
      return { ...DEFAULT_AI_BLOG_CONFIG, ...doc.value };
    }
    return { ...DEFAULT_AI_BLOG_CONFIG };
  }

  async updateAutoConfig(partial: Partial<AiBlogAutoConfig>): Promise<AiBlogAutoConfig> {
    const current = await this.getAutoConfig();
    const next: AiBlogAutoConfig = {
      ...current,
      enabled: typeof partial.enabled === 'boolean' ? partial.enabled : current.enabled,
      autoPublish:
        typeof partial.autoPublish === 'boolean' ? partial.autoPublish : current.autoPublish,
      maxPostsPerDay: Math.min(5, Math.max(1, Number(partial.maxPostsPerDay || current.maxPostsPerDay))),
      topics: Array.isArray(partial.topics) && partial.topics.length > 0 ? partial.topics : current.topics,
    };

    await this.settingModel.findOneAndUpdate(
      { key: 'ai_blog_auto_config' },
      {
        $set: {
          key: 'ai_blog_auto_config',
          value: next,
          description: 'Cấu hình AI tự động nghiên cứu tin Game & đăng bài tin tức',
        },
      },
      { upsert: true, new: true },
    );
    return next;
  }

  /**
   * Quét tin tức thật từ Google News RSS chuyên ngành Game (chỉ lấy tin thật, có nguồn gốc rõ ràng)
   */
  async researchTrendingGamingTopics(customKeyword?: string): Promise<{
    topics: TrendingGamingTopic[];
    keywords: string[];
  }> {
    const q = (
      customKeyword?.trim() ||
      '"Liên Minh Huyền Thoại" OR "Valorant" OR "Liên Quân Mobile" OR "Đấu Trường Chân Lý" OR "Esports"'
    ).trim();

    const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=vi&gl=VN&ceid=VN:vi`;

    const topics: TrendingGamingTopic[] = [];
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(rssUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': 'LeoRankGG-NewsResearch/1.0' },
      });
      clearTimeout(timeout);

      if (res.ok) {
        const xml = await res.text();
        const itemMatches = xml.match(/<item>([\s\S]*?)<\/item>/g) || [];

        for (const itemXml of itemMatches.slice(0, 15)) {
          const rawTitle = itemXml.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '';
          const rawLink = itemXml.match(/<link>([\s\S]*?)<\/link>/)?.[1] || '';
          const rawPubDate = itemXml.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] || '';
          const rawSource = itemXml.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] || 'Google News Esports';

          const cleanTitle = this.decodeXmlEntities(rawTitle).replace(/\s+-\s+[^-]+$/, '').trim();
          const cleanSource = this.decodeXmlEntities(rawSource);
          const lower = cleanTitle.toLowerCase();

          if (!cleanTitle || cleanTitle.length < 15) continue;
          if (FORBIDDEN_KEYWORDS.some((bad) => lower.includes(bad))) continue;

          const { gameTag, thumbnail } = this.detectGameTag(cleanTitle);
          topics.push({
            title: cleanTitle,
            link: this.decodeXmlEntities(rawLink),
            source: cleanSource || 'Esports News',
            pubDate: rawPubDate ? new Date(rawPubDate).toISOString() : new Date().toISOString(),
            gameTag,
            thumbnail,
          });
        }
      }
    } catch (err: any) {
      this.logger.warn(`Không thể tải Google News RSS: ${err?.message || err}`);
    }

    const keywords = [
      'Liên Minh Huyền Thoại',
      'Meta LMHT',
      'Valorant VCT',
      'Leo Rank Valorant',
      'Liên Quân Mobile',
      'Đấu Trường Chân Lý TFT',
      'Tốc Chiến Wild Rift',
      'CS2 Premier',
      'Cẩm nang Macro',
      'Tin tức Esports',
    ];

    return { topics: topics.slice(0, 10), keywords };
  }

  /**
   * Biên tập bài viết chuẩn SEO, chống bịa đặt (chỉ dựa trên nguồn thật hoặc kiến thức kỹ thuật game đã kiểm chứng)
   */
  async generateAndPublishPost(params: {
    topicTitle?: string;
    sourceUrl?: string;
    sourceName?: string;
    gameTag?: string;
    publishImmediately?: boolean;
    authorId?: string;
  }): Promise<any> {
    let topicTitle = (params.topicTitle || '').trim();
    let sourceUrl = (params.sourceUrl || '').trim();
    let sourceName = (params.sourceName || '').trim();
    let gameTag = (params.gameTag || '').trim();
    let thumbnail = GAMING_THUMBNAILS.LOL;

    // Nếu không truyền chủ đề cụ thể -> tự động quét tin game nóng nhất chưa từng đăng
    if (!topicTitle) {
      const { topics } = await this.researchTrendingGamingTopics();
      for (const item of topics) {
        const exists = await this.blogModel.exists({
          $or: [{ sourceUrl: item.link }, { title: item.title }],
        });
        if (!exists) {
          topicTitle = item.title;
          sourceUrl = item.link;
          sourceName = item.source;
          gameTag = item.gameTag;
          thumbnail = item.thumbnail;
          break;
        }
      }
    } else {
      const detected = this.detectGameTag(`${topicTitle} ${gameTag}`);
      gameTag = gameTag || detected.gameTag;
      thumbnail = detected.thumbnail;
    }

    if (!topicTitle) {
      throw new Error('Không tìm thấy chủ đề tin game mới phù hợp để biên tập lúc này.');
    }

    // Tìm authorId hợp lệ (ưu tiên admin truyền vào hoặc admin đầu tiên trong DB)
    let authorObjectId: Types.ObjectId;
    if (params.authorId && Types.ObjectId.isValid(params.authorId)) {
      authorObjectId = new Types.ObjectId(params.authorId);
    } else {
      const admin = await this.userModel.findOne({ role: 'ADMIN' }).select('_id').lean();
      authorObjectId = admin ? new Types.ObjectId(String(admin._id)) : new Types.ObjectId();
    }

    const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
    let finalTitle = topicTitle;
    let finalExcerpt = `Cập nhật và phân tích góc nhìn chuyên sâu về chủ đề "${topicTitle}" dành cho cộng đồng game thủ ${gameTag}.`;
    let finalContent = '';
    let finalTags: string[] = [gameTag, 'Tin tức Esports', 'Cẩm nang Meta'];

    if (geminiKey) {
      try {
        const prompt = `Bạn là biên tập viên chuyên ngành Game & Esports của nền tảng LEORANK GG (Việt Nam).
Hãy viết một bài tin tức/phân tích chuẩn SEO bằng tiếng Việt dựa trên chủ đề thật sau:
- Chủ đề: "${topicTitle}"
- Tựa game liên quan: "${gameTag}"
- Nguồn tin gốc: "${sourceName || 'Cộng đồng Esports'}" ${sourceUrl ? `(${sourceUrl})` : ''}

QUY TẮC PHÁP LÝ & CHỐNG BỊA ĐẶT (BẮT BUỘC TUYỆT ĐỐI):
1. KHÔNG ĐƯỢC bịa đặt số liệu, tỷ số trận đấu, ngày giờ phát hành hoặc phát ngôn của tuyển thủ/nhà phát hành nếu không có chắc chắn trong chủ đề.
2. Tập trung phân tích góc nhìn chuyên môn game (meta, lối chơi, tác động đến cộng đồng game thủ, kinh nghiệm leo rank).
3. KHÔNG đề cập cờ bạc, cá độ, hack/cheat hay nội dung nhạy cảm vi phạm pháp luật Việt Nam.
4. Viết HTML sạch gồm các thẻ <h2>, <h3>, <p>, <ul>, <li>, <strong> (không dùng <html>, <body>, <script>).
5. Cuối bài có 1 đoạn ngắn ghi rõ nguồn tham khảo nếu có sourceName.

Trả về DUY NHẤT một JSON hợp lệ (không bọc markdown) theo đúng cấu trúc:
{
  "title": "Tiêu đề hấp dẫn, chuẩn SEO (55-85 ký tự)",
  "excerpt": "Mô tả ngắn súc tích (120-165 ký tự)",
  "content": "<h2>...</h2><p>...</p>...",
  "tags": ["Tag 1", "Tag 2", "Tag 3"]
}`;

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.4,
                responseMimeType: 'application/json',
              },
            }),
          },
        );

        if (response.ok) {
          const data: any = await response.json();
          const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const parsed = JSON.parse(rawText);
          if (parsed?.title && parsed?.content) {
            finalTitle = String(parsed.title).trim();
            finalExcerpt = String(parsed.excerpt || finalExcerpt).trim();
            finalContent = String(parsed.content).trim();
            if (Array.isArray(parsed.tags) && parsed.tags.length > 0) {
              finalTags = parsed.tags.map((t: any) => String(t).trim()).filter(Boolean).slice(0, 5);
            }
          }
        }
      } catch (err: any) {
        this.logger.warn(`Gemini biên tập bài viết thất bại, chuyển sang mẫu an toàn: ${err?.message || err}`);
      }
    }

    // Fallback an toàn 100% không bịa đặt nếu server chưa có GEMINI_API_KEY
    if (!finalContent) {
      finalContent = `
<h2>Tổng quan sự kiện nổi bật trong cộng đồng ${gameTag}</h2>
<p>Chủ đề <strong>${finalTitle}</strong> hiện đang thu hút sự quan tâm lớn từ cộng đồng người chơi ${gameTag} và giới theo dõi Esports. Đây là một trong những điểm nhấn đáng chú ý giúp game thủ nắm bắt kịp thời xu hướng meta và thay đổi mới nhất.</p>
<h2>Tác động tới trải nghiệm leo rank của game thủ</h2>
<ul>
  <li><strong>Cập nhật tư duy chiến thuật:</strong> Người chơi nên theo dõi sát các thay đổi xoay quanh chủ đề này để điều chỉnh bể tướng, lối lên trang bị hoặc cách phối hợp đồng đội.</li>
  <li><strong>Tối ưu hiệu quả thi đấu:</strong> Giữ tâm lý ổn định, chọn khung giờ leo rank phù hợp và nắm rõ vai trò sở trường luôn là chìa khóa duy trì tỷ lệ thắng cao.</li>
  <li><strong>Theo dõi thông tin chính thống:</strong> Luôn cập nhật thông báo từ nhà phát hành và các kênh tin tức Esports uy tín để tránh thông tin sai lệch.</li>
</ul>
<h2>Kết luận</h2>
<p>Đội ngũ biên tập <strong>LEORANK GG</strong> sẽ tiếp tục theo dõi và cập nhật thêm những phân tích chuyên sâu xoay quanh <strong>${gameTag}</strong> trong các bản tin tiếp theo.</p>
${sourceName ? `<p><em>Nguồn tham khảo: ${sourceName}${sourceUrl ? ` — <a href="${sourceUrl}" target="_blank" rel="noopener noreferrer">Xem tin gốc</a>` : ''}</em></p>` : ''}
      `.trim();
    }

    const isPublished = params.publishImmediately !== false;
    const dynamicThumbnail = `/api/og/blog?title=${encodeURIComponent(finalTitle)}&game=${encodeURIComponent(gameTag)}`;
    const blog = await this.blogModel.create({
      title: finalTitle,
      slug: this.slugify(finalTitle),
      excerpt: finalExcerpt,
      content: finalContent,
      thumbnail: dynamicThumbnail || thumbnail,
      tags: finalTags,
      isPublished,
      author: authorObjectId,
      sourceUrl: sourceUrl || undefined,
      sourceName: sourceName || undefined,
      isAiGenerated: true,
    });

    // Cập nhật lastRunAt vào config
    const cfg = await this.getAutoConfig();
    await this.settingModel.findOneAndUpdate(
      { key: 'ai_blog_auto_config' },
      {
        $set: {
          value: {
            ...cfg,
            lastRunAt: new Date().toISOString(),
            lastGeneratedTitle: finalTitle,
          },
        },
      },
      { upsert: true },
    );

    return { success: true, blog };
  }

  /**
   * Cron tự động chạy 09:00 sáng mỗi ngày (GMT+7 = 02:00 UTC)
   */
  @Cron('0 2 * * *')
  async handleDailyAutoBlogCron() {
    const cfg = await this.getAutoConfig();
    if (!cfg.enabled) return;

    this.logger.log(`[AI Auto-Blog] Bắt đầu phiên nghiên cứu & đăng bài tự động (max=${cfg.maxPostsPerDay})...`);
    try {
      for (let i = 0; i < cfg.maxPostsPerDay; i += 1) {
        await this.generateAndPublishPost({
          publishImmediately: cfg.autoPublish,
        });
      }
    } catch (err: any) {
      this.logger.error(`[AI Auto-Blog] Lỗi phiên tự động: ${err?.message || err}`);
    }
  }

  /**
   * Thay thế toàn bộ bài cũ bằng 10 bài viết ngành Game chuẩn xác, không bịa đặt, chuẩn SEO
   */
  async replaceWith10GamingPosts(authorId: string) {
    const authorObjectId = Types.ObjectId.isValid(authorId)
      ? new Types.ObjectId(authorId)
      : new Types.ObjectId();

    const articles = [
      {
        title: 'Cẩm Nang Kiểm Soát Tầm Nhìn & Mục Tiêu Lớn Trong Liên Minh Huyền Thoại',
        excerpt: 'Hướng dẫn chi tiết cách cắm mắt kiểm soát, thiết lập thế lính trước khi Rồng và Baron xuất hiện giúp tăng tỷ lệ thắng rõ rệt ở rank đơn.',
        thumbnail: '/images/games/lol-card.jpg',
        tags: ['Liên Minh Huyền Thoại', 'Cẩm nang Meta', 'Leo Rank'],
        content: `<h2>Vì sao kiểm soát tầm nhìn quyết định 70% thắng bại ở rank cao?</h2>
<p>Trong <strong>Liên Minh Huyền Thoại</strong>, kỹ năng đi đường giúp bạn có lợi thế ban đầu, nhưng <strong>tầm nhìn (Vision Control)</strong> và khả năng vận hành mục tiêu lớn mới là yếu tố biến lợi thế thành chiến thắng. Một pha kiểm soát bản đồ tốt giúp cả đội tránh bị bắt lẻ và chủ động mở giao tranh ở vị trí thuận lợi.</p>
<h2>Quy tắc vàng 60 giây trước mục tiêu lớn</h2>
<ul>
  <li><strong>Đẩy cao đợt lính đường giữa (Mid Priority):</strong> Trước khi Rồng hoặc Baron xuất hiện 45–60 giây, hãy cùng đồng đội đẩy lính vào trụ đối phương để ép địch phải lựa chọn giữa việc ăn lính hoặc ra tranh chấp.</li>
  <li><strong>Thiết lập mắt sâu và Mắt Kiểm Soát:</strong> Đặt Mắt Kiểm Soát ở các bụi chạc ba và lối vào rừng địch thay vì chỉ cắm sát hang mục tiêu.</li>
  <li><strong>Đổi Phụ Kiện hợp lý:</strong> Người đi Rừng và Hỗ Trợ cần chuyển sang Máy Quét sớm để xóa tầm nhìn đối phương trước mỗi pha giao tranh.</li>
</ul>
<h2>Kết luận</h2>
<p>Duy trì thói quen mua Mắt Kiểm Soát mỗi lần biến về và di chuyển theo nhịp mục tiêu sẽ giúp bạn bứt phá khỏi các bậc rank trung bình một cách bền vững.</p>`,
      },
      {
        title: 'Hướng Dẫn Quản Lý Thế Lính (Wave Management) Cơ Bản Đến Nâng Cao Trong LMHT',
        excerpt: 'Hiểu đúng 3 kỹ thuật Đóng Băng (Freeze), Đẩy Chậm (Slow Push) và Đẩy Nhanh (Fast Push) để tạo chênh lệch vàng và kinh nghiệm vượt trội.',
        thumbnail: '/images/games/lol-card.jpg',
        tags: ['Liên Minh Huyền Thoại', 'Cẩm nang Meta', 'Guide'],
        content: `<h2>3 trạng thái thế lính mọi người chơi đường đơn cần nắm vững</h2>
<p>Quản lý thế lính là kỹ năng phân biệt rõ rệt giữa người chơi bậc Bạch Kim và bậc Cao Thủ trở lên trong <strong>Liên Minh Huyền Thoại</strong>. Khi kiểm soát được đợt lính, bạn có thể tạo lợi thế mà không cần mạo hiểm đổi mạng.</p>
<ul>
  <li><strong>Đóng băng lính (Freeze):</strong> Giữ lại khoảng 3–4 lính đánh xa của địch ngay ngoài tầm bắn trụ nhà. Kỹ thuật này buộc đối thủ phải dâng cao nếu muốn ăn lính, mở ra cơ hội gank cực đẹp cho rừng nhà.</li>
  <li><strong>Đẩy chậm (Slow Push):</strong> Chỉ kết liễu lính ở lượng máu thấp nhất để dồn 2–3 đợt lính lại với nhau. Khi đợt lính khổng lồ tràn vào trụ địch, bạn có thời gian biến về hoặc di chuyển hỗ trợ mục tiêu mà không mất tài nguyên.</li>
  <li><strong>Đẩy nhanh (Fast Push):</strong> Dùng kỹ năng dọn lính nhanh nhất có thể ngay khi đối thủ biến về hoặc đảo đường, nhằm ép trụ địch ăn hết lính và làm mất kinh nghiệm của đối phương.</li>
</ul>
<h2>Áp dụng vào thực chiến</h2>
<p>Hãy tập quan sát bản đồ nhỏ trước khi quyết định đẩy hay giữ lính. Chỉ cần làm chủ đúng thời điểm Slow Push và Freeze, chỉ số lính (CS/phút) và tỷ lệ thắng của bạn sẽ cải thiện rõ rệt.</p>`,
      },
      {
        title: 'Bí Quyết Kê Tâm (Crosshair Placement) & Kiểm Soát Độ Giật Súng Trong Valorant',
        excerpt: 'Tối ưu độ nhạy chuột, cách đặt tâm ngang tầm đầu và kỹ thuật Counter-Strafing giúp cải thiện tỷ lệ Headshot nhanh chóng trong Valorant.',
        thumbnail: '/images/games/val-card.jpg',
        tags: ['Valorant', 'Cẩm nang Meta', 'FPS'],
        content: `<h2>Crosshair Placement — Nền tảng của mọi pha hạ gục chuẩn xác</h2>
<p>Trong <strong>Valorant</strong>, phần lớn các pha đấu súng được định đoạt trong tích tắc đầu tiên. Thay vì dựa hoàn toàn vào phản xạ vẩy tâm (flick), người chơi bậc Immortal và Radiant luôn đặt sẵn tâm súng ở đúng <strong>ngang tầm đầu (head level)</strong> tại góc mà đối thủ có khả năng bước ra.</p>
<h2>3 thói quen giúp tăng tỷ lệ Headshot</h2>
<ul>
  <li><strong>Giữ khoảng cách tâm khỏi mép tường:</strong> Đừng đặt tâm dính sát mép tường nếu bạn không có phản xạ quá nhanh; hãy chừa một khoảng nhỏ để kịp bóp cò khi đối thủ chạy ngang qua (wide swing).</li>
  <li><strong>Dừng di chuyển trước khi bắn (Deadzoning / Counter-Strafing):</strong> Đạn chỉ đi chính xác khi nhân vật đứng yên. Tập nhịp di chuyển trái – phải, dừng ngắn và bắn 2–3 viên gọn gàng thay vì sấy liên tục.</li>
  <li><strong>Khởi động 10 phút trong The Range:</strong> Bắn bot ở chế độ tĩnh kết hợp di chuyển nhẹ mỗi ngày trước khi vào trận xếp hạng giúp tay quen cảm giác chuột ổn định.</li>
</ul>`,
      },
      {
        title: 'Cách Quản Lý Kinh Tế (Economy) Thông Minh Trong Valorant Để Không Bị Thua Chuỗi',
        excerpt: 'Nắm vững nguyên tắc Eco, Force Buy và Bonus Round trong Valorant giúp cả đội luôn giữ lượng trang bị tối ưu ở những round đấu then chốt.',
        thumbnail: '/images/games/val-card.jpg',
        tags: ['Valorant', 'Chiến thuật', 'Leo Rank'],
        content: `<h2>Vì sao thua kinh tế thường dẫn đến thua cả ván đấu?</h2>
<p>Một sai lầm phổ biến ở các bậc rank thấp trong <strong>Valorant</strong> là mỗi thành viên tự mua súng theo cảm tính, dẫn đến tình trạng người có Rifle, người chỉ cầm súng lục trong nhiều round liên tiếp.</p>
<h2>Nguyên tắc mua đồ đồng bộ cho cả đội</h2>
<ul>
  <li><strong>Round 2 sau khi thắng Pistol:</strong> Nên mua đồng bộ SMG/Rifle + giáp để tận dụng lợi thế trang bị, tránh chủ quan bị đối phương lật kèo bằng súng lục.</li>
  <li><strong>Round Eco chuẩn:</strong> Khi cả đội thiếu tiền, hãy giữ lại tối thiểu khoảng <strong>1.900 – 2.000 Credits</strong> (tùy chuỗi thua) để chắc chắn mua đủ Rifle + Giáp nặng + Kỹ năng ở round tiếp theo.</li>
  <li><strong>Luôn kiểm tra tiền đồng đội trước khi mua:</strong> Bấm phím Tab đầu mỗi round để đảm bảo cả 5 người cùng Eco hoặc cùng Full Buy.</li>
</ul>`,
      },
      {
        title: 'Cẩm Nang Di Chuyển & Kiểm Soát Rừng Hiệu Quả Trong Liên Quân Mobile (AOV)',
        excerpt: 'Tối ưu vòng rừng đầu trận, thời điểm ăn Tà Thần Caesar / Rồng Hắc Ám và cách hỗ trợ chủ lực để áp đảo thế trận Liên Quân Mobile.',
        thumbnail: '/images/games/aov-card.jpg',
        tags: ['Liên Quân Mobile', 'Cẩm nang Meta', 'MOBA'],
        content: `<h2>Tầm quan trọng của nhịp độ 4 phút đầu trận</h2>
<p><strong>Liên Quân Mobile (AOV)</strong> có tiết tấu trận đấu nhanh, trong đó giai đoạn 4 phút đầu quyết định trực tiếp đội nào nắm quyền chủ động kiểm soát bản đồ. Người đi Rừng và Trợ Thủ đóng vai trò mở nhịp giao tranh cho cả đội.</p>
<h2>Lộ trình di chuyển tối ưu cho team</h2>
<ul>
  <li><strong>Đọc hướng rừng đối phương:</strong> Trợ Thủ nên kiểm tra nhẹ bãi bùa địch ở đầu trận để biết rừng địch bắt đầu từ bùa Đỏ hay bùa Xanh, từ đó cảnh báo sớm cho đường Rồng và đường Tà Thần.</li>
  <li><strong>Ưu tiên mục tiêu đầu tiên:</strong> Sau khi đạt cấp 4, hãy tập trung ăn mục tiêu ở cánh có thế lính đẹp thay vì cố lao vào giao tranh 50-50 dưới trụ địch.</li>
  <li><strong>Bảo kê Xạ Thủ ở giai đoạn giữa trận:</strong> Khi đã có lợi thế trụ ngoài, hãy đi cùng nhau ép tài nguyên rừng địch và mở đường cho Xạ Thủ phá công trình.</li>
</ul>`,
      },
      {
        title: 'Chiến Thuật Quản Lý Vàng & Chuỗi Thắng/Thua Trong Đấu Trường Chân Lý (ĐTCL / TFT)',
        excerpt: 'Cách giữ mốc lợi tức 50 vàng, chọn thời điểm lên cấp Fast 8 hoặc Reroll hợp lý để vào Top 4 ổn định trong Đấu Trường Chân Lý.',
        thumbnail: '/images/games/tft-card.jpg',
        tags: ['ĐTCL / TFT', 'Cẩm nang Meta', 'Chiến thuật'],
        content: `<h2>Kinh tế là xương sống của mọi giáo án ĐTCL</h2>
<p>Trong <strong>Đấu Trường Chân Lý (TFT)</strong>, việc hiểu rõ cơ chế lợi tức (Interest) và chọn đúng nhịp lên cấp giúp bạn xoay bài linh hoạt trước mọi lobby cạnh tranh cao.</p>
<h2>3 lối chơi kinh tế phổ biến nhất</h2>
<ul>
  <li><strong>Slow Roll (Reroll ở 50 vàng):</strong> Giữ trên 50 vàng để nhận tối đa 5 vàng lợi tức mỗi vòng và chỉ dùng phần vàng dư để tìm tướng 1–3 tiền lên 3 sao.</li>
  <li><strong>Fast 8 / Fast 9:</strong> Tối ưu đội hình giữ máu tốt ở đầu trận, tích vàng nhanh để lên cấp 8 sớm, tìm bộ khung tướng 4–5 tiền chủ lực trước đối thủ.</li>
  <li><strong>Linh hoạt ghép trang bị sớm (Slam Items):</strong> Đừng giữ quá nhiều mảnh trang bị trên hàng chờ; ghép sớm các món đa dụng (giáp, hồi năng lượng, xuyên kháng) giúp bạn giữ chuỗi thắng và bảo toàn lượng máu cực tốt.</li>
</ul>`,
      },
      {
        title: 'Khác Biệt Cốt Lõi Khi Leo Rank Liên Minh: Tốc Chiến (Wild Rift) So Với Bản PC',
        excerpt: 'Nhịp độ bản đồ nhỏ hơn, tầm quan trọng của trang bị Giày kích hoạt và cách tận dụng lợi thế giao tranh tổng trong Tốc Chiến.',
        thumbnail: '/images/games/wildrift-card.jpg',
        tags: ['Tốc Chiến', 'Cẩm nang Meta', 'Mobile Gaming'],
        content: `<h2>Nhịp độ nhanh và yêu cầu di chuyển liên tục</h2>
<p>Dù chia sẻ chung vũ trụ với phiên bản PC, <strong>Liên Minh Huyền Thoại: Tốc Chiến (Wild Rift)</strong> sở hữu bản đồ gọn hơn và thời lượng trung bình mỗi trận chỉ từ 15–20 phút. Điều này khiến mọi quyết định di chuyển đều có sức nặng lớn hơn.</p>
<h2>Những điểm cần tối ưu khi leo rank Tốc Chiến</h2>
<ul>
  <li><strong>Lên Phù Phép Giày đúng thời điểm:</strong> Đồng Hồ Cát, Giải Thuật hay Dây Chuyền Chuộc Tội có thể xoay chuyển hoàn toàn cục diện giao tranh tổng.</li>
  <li><strong>Tận dụng quả hồi phục và mục tiêu sớm:</strong> Kiểm soát Cua Kỳ Cục và Sứ Giả Khe Nứt giúp đội bạn lấy lớp giáp trụ rất nhanh.</li>
  <li><strong>Giao tiếp nhanh qua Ping:</strong> Sử dụng hệ thống ping mục tiêu giúp đồng đội tập hợp kịp thời trong các trận đấu xếp hạng đơn.</li>
</ul>`,
      },
      {
        title: 'Hướng Dẫn Cải Thiện Giao Tiếp & Dùng Bom Tiện Ích (Utility) Trong CS2 Premier',
        excerpt: 'Cách ném Smoke, Flash hỗ trợ đồng đội và đọc tình huống bản đồ giúp tăng tỷ lệ thắng trong chế độ Premier của Counter-Strike 2.',
        thumbnail: '/images/games/cs2-card.jpg',
        tags: ['CS2', 'Cẩm nang Meta', 'FPS'],
        content: `<h2>Utility — Vũ khí tạo lợi thế lớn nhất trong CS2</h2>
<p>Trong <strong>Counter-Strike 2 (CS2)</strong>, hệ thống khói động (volumetric smoke) mở ra rất nhiều chiến thuật mới. Chỉ cần nắm vững 3–4 góc ném Smoke và Flash cơ bản cho từng bản đồ quen thuộc, bạn đã có thể tạo lợi thế rõ rệt cho cả đội.</p>
<h2>Mẹo giao tiếp ngắn gọn và hiệu quả</h2>
<ul>
  <li><strong>Báo thông tin ngắn, rõ, chính xác:</strong> Nêu số lượng địch, vị trí và lượng máu còn lại (nếu có) thay vì nói quá dài làm át tiếng bước chân của đồng đội.</li>
  <li><strong>Phối hợp Pop-Flash:</strong> Nhờ đồng đội ném Flash trước khi bạn mở góc giúp đối thủ không kịp quay mặt né mù.</li>
  <li><strong>Giữ kỷ luật vị trí phòng thủ:</strong> Đừng đẩy lẻ khi đội bạn đang hơn người hoặc đã đặt bom thành công.</li>
</ul>`,
      },
      {
        title: 'Tổng Hợp Các Giải Đấu Esports Lớn Trên Thế Giới Mà Game Thủ Không Nên Bỏ Lỡ',
        excerpt: 'Điểm qua hệ thống giải đấu chuyên nghiệp hàng đầu của LMHT (LCK, LPL, MSI, CKTG), Valorant (VCT) và Liên Quân Mobile (APL, AIC).',
        thumbnail: '/images/games/lol-card.jpg',
        tags: ['Tin tức Esports', 'Esports', 'Liên Minh Huyền Thoại'],
        content: `<h2>Bức tranh toàn cảnh hệ thống giải đấu Esports chuyên nghiệp</h2>
<p>Thể thao điện tử (Esports) ngày càng phát triển chuyên nghiệp với các hệ thống giải đấu quy mô toàn cầu, thu hút hàng triệu khán giả theo dõi trực tiếp mỗi mùa giải.</p>
<h2>Những hệ thống giải đấu tiêu biểu</h2>
<ul>
  <li><strong>Liên Minh Huyền Thoại:</strong> Các giải khu vực lớn như LCK (Hàn Quốc), LPL (Trung Quốc), LEC (Châu Âu), LCP (Châu Á - Thái Bình Dương) cùng hai giải quốc tế đỉnh cao là MSI và Chung Kết Thế Giới (Worlds).</li>
  <li><strong>Valorant Champions Tour (VCT):</strong> Hệ thống giải đấu toàn cầu gồm các khu vực Pacific, Americas, EMEA, China, tiến tới Masters và Valorant Champions.</li>
  <li><strong>Liên Quân Mobile:</strong> Đấu Trường Danh Vọng (Việt Nam) cùng các giải quốc tế APL và AIC luôn nhận được sự cổ vũ cuồng nhiệt từ cộng đồng Việt Nam.</li>
</ul>
<p>Theo dõi các trận đấu đỉnh cao không chỉ mang lại cảm xúc mãn nhãn mà còn là cách học hỏi tư duy chiến thuật, cách cấm chọn và phối hợp đồng đội tuyệt vời nhất.</p>`,
      },
      {
        title: '5 Nguyên Tắc Bảo Mật Tài Khoản Game & Chống Mất Nick Mọi Game Thủ Cần Biết',
        excerpt: 'Hướng dẫn bật xác thực 2 lớp (2FA), nhận diện link lừa đảo giả mạo nhận skin miễn phí và cách bảo vệ tài khoản Riot / Garena an toàn tuyệt đối.',
        thumbnail: '/images/games/val-card.jpg',
        tags: ['Cẩm nang Meta', 'Bảo mật', 'Tin tức Esports'],
        content: `<h2>Bảo vệ tài khoản game giá trị của bạn trước rủi ro đánh cắp</h2>
<p>Tài khoản game chứa nhiều vật phẩm, trang phục và công sức cày cuốc lâu dài luôn là mục tiêu của các đường link giả mạo. Áp dụng 5 nguyên tắc đơn giản dưới đây sẽ giúp bạn bảo vệ tài khoản an toàn tối đa.</p>
<h2>5 bước bảo mật bắt buộc nên làm ngay</h2>
<ul>
  <li><strong>Bật xác thực 2 yếu tố (2FA):</strong> Luôn kích hoạt bảo mật 2 lớp qua Email hoặc ứng dụng Authenticator trên tài khoản Riot, Steam và Garena.</li>
  <li><strong>Cảnh giác tuyệt đối với link "nhận skin/quân huy miễn phí":</strong> Không bao giờ đăng nhập tài khoản vào các trang web lạ có tên miền giả mạo.</li>
  <li><strong>Không dùng chung mật khẩu:</strong> Sử dụng mật khẩu mạnh riêng biệt cho tài khoản game và email khôi phục.</li>
  <li><strong>Kiểm tra thiết bị đăng nhập định kỳ:</strong> Đăng xuất khỏi tất cả phiên lạ ngay khi thấy thông báo bất thường.</li>
  <li><strong>Giữ bí mật mã OTP:</strong> Không chia sẻ mã xác nhận đăng nhập cho bất kỳ ai không đáng tin cậy.</li>
</ul>`,
      },
    ];

    // Xóa toàn bộ bài viết cũ và chèn 10 bài mới ngành Game
    await this.blogModel.deleteMany({});
    const now = Date.now();
    const docs = articles.map((item, idx) => ({
      title: item.title,
      slug: this.slugify(item.title) + '-' + (idx + 1),
      excerpt: item.excerpt,
      content: item.content,
      thumbnail: `/api/og/blog?title=${encodeURIComponent(item.title)}&game=${encodeURIComponent(item.tags[0] || 'Esports')}`,
      tags: item.tags,
      isPublished: true,
      views: 0,
      author: authorObjectId,
      isAiGenerated: false,
      createdAt: new Date(now - idx * 3600 * 1000 * 6),
      updatedAt: new Date(now - idx * 3600 * 1000 * 6),
    }));

    const inserted = await this.blogModel.insertMany(docs);
    return {
      success: true,
      count: inserted.length,
      message: `Đã thay thế thành công toàn bộ bằng ${inserted.length} bài viết chuyên ngành Game!`,
    };
  }
}
