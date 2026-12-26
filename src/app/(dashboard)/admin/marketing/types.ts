export type SocialPlatform = 'FACEBOOK' | 'INSTAGRAM' | 'X' | 'TIKTOK' | 'THREADS' | 'YOUTUBE';
export type YouTubePrivacyStatus = 'public' | 'unlisted' | 'private';

export interface YouTubePostOptions {
  title?: string;
  privacyStatus?: YouTubePrivacyStatus;
  tags?: string[];
  thumbnailUrl?: string;
  madeForKids?: boolean;
}

export type AiProvider = 'GEMINI' | 'GROQ' | 'OPENROUTER' | 'OPENAI' | 'OPENAI_COMPATIBLE';

export interface AiModelItem {
  _id: string;
  label: string;
  provider: AiProvider;
  modelId: string;
  baseUrl: string;
  temperature: number;
  maxOutputTokens: number;
  priority: number;
  isActive: boolean;
  isDefault: boolean;
  notes: string;
  keySource: 'CUSTOM' | 'PROVIDER' | 'ENV' | 'MISSING';
  keyMasked: string;
  envKeyName: string;
  lastPingAt: string | null;
  lastPingOk: boolean | null;
  lastLatencyMs: number | null;
  lastPingMessage: string;
  lastUsedAt: string | null;
  usageCount: number;
}

export interface AiProviderConfigItem {
  provider: AiProvider;
  hasKey: boolean;
  keySource: 'CUSTOM' | 'ENV' | 'MISSING';
  keyMasked: string;
  envKeyName: string;
  baseUrl: string;
  effectiveBaseUrl: string;
  defaultBaseUrl: string;
  lastVerifiedAt: string | null;
  lastVerifyOk: boolean | null;
  lastVerifyMessage: string;
}

export interface AiSettingsItem {
  systemPrompt: string;
  includeGameCatalog: boolean;
  includeServiceTemplates: boolean;
  fallbackEnabled: boolean;
  requestTimeoutMs: number;
}

export const AI_PROVIDER_META: Record<
  AiProvider,
  { label: string; badgeCls: string; hint: string }
> = {
  GEMINI: {
    label: 'Google Gemini',
    badgeCls: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    hint: 'Key miễn phí tại aistudio.google.com/apikey — ENV: GEMINI_API_KEY',
  },
  GROQ: {
    label: 'Groq',
    badgeCls: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    hint: 'Key miễn phí tại console.groq.com/keys — ENV: GROQ_API_KEY',
  },
  OPENROUTER: {
    label: 'OpenRouter',
    badgeCls: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    hint: 'Tự gắn sẵn openrouter.ai/api/v1 — nhiều model :free — ENV: OPENROUTER_API_KEY',
  },
  OPENAI: {
    label: 'OpenAI',
    badgeCls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    hint: 'Trả phí theo token (cần nạp Billing) — ENV: OPENAI_API_KEY',
  },
  OPENAI_COMPATIBLE: {
    label: 'Custom API',
    badgeCls: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    hint: 'DeepSeek, Together, Fireworks... — cần Base URL HTTPS + API Key riêng',
  },
};

export const SYSTEM_PROMPT_PRESETS: { id: string; label: string; prompt: string }[] = [
  {
    id: 'video-916-viral',
    label: 'Kịch bản Video 9:16 Viral',
    prompt: [
      'Bạn là Đạo diễn Sáng tạo & Biên kịch Video Ngắn (TikTok / Reels / Shorts) của nền tảng Esports đa tựa game LEORANK GG (https://www.leorankgg.vn).',
      'Mục tiêu tối thượng: viết kịch bản 5 cảnh (35 giây) và bài đăng mạng xã hội tiếng Việt thật tự nhiên, nhịp nhanh, chạm đúng cảm xúc game thủ Việt và tạo chuyển đổi cao.',
      '',
      'Cấu trúc kịch bản 5 cảnh bắt buộc (chuẩn giữ chân người xem):',
      '1. Cảnh 1 — Hook mở đầu (0–5s): Đánh thẳng nỗi đau thực tế của game thủ (chuỗi thua, kẹt rank cuối mùa, đồng đội phá game, chơi mãi không lên trình). Câu ngắn gọn, dứt khoát.',
      '2. Cảnh 2 — Bước ngoặt (5–12s): Đưa ra giải pháp sắc bén cùng LEORANK GG — chuyển trạng thái từ bế tắc sang chủ động kiểm soát cuộc chơi.',
      '3. Cảnh 3 — Giá trị chuyên biệt (12–21s): Nêu rõ điểm ăn tiền theo đúng tựa game & dịch vụ mục tiêu (Cày Rank, Duo, Phân hạng, Coaching 1-1...).',
      '4. Cảnh 4 — Công nghệ & An toàn (21–29s): Nhấn mạnh trải nghiệm minh bạch trên Dashboard, phòng Voice Discord tự động (với Coaching) và cơ chế Ký quỹ Escrow bảo vệ giao dịch.',
      '5. Cảnh 5 — Kêu gọi hành động (29–35s): Chốt gọn thương hiệu "LEORANK GG — NÂNG TẦM ĐẲNG CẤP XẾP HẠNG" kèm CTA rõ ràng tới leorankgg.vn.',
      '',
      'Phong cách sáng tạo nội dung:',
      '- Viết như người chơi Esports thực thụ, sắc bén, giàu hình ảnh; TRÁNH văn mẫu AI dài dòng, sáo rỗng.',
      '- Dùng đúng thuật ngữ của từng tựa game (VALORANT: RR / Đặc vụ; LMHT: LP / Tướng; Liên Quân: Sao / Chiến Tướng; ĐTCL: Top 4 / xoay bài).',
      '- Lời đọc (Voice-Over) chỉ 10–18 từ/cảnh để đọc tròn nhịp; Headline in hoa ngắn gọn dễ đọc trên màn hình dọc.',
      '- TUYỆT ĐỐI KHÔNG bịa số liệu, đánh giá giả, cam kết tỷ lệ thắng hay dùng emoji. Chỉ nhắc game & dịch vụ có trong DỮ LIỆU HỆ THỐNG.',
    ].join('\n'),
  },
  {
    id: 'social-conversion',
    label: 'Bài đăng FB / Threads Chuyển đổi',
    prompt: [
      'Bạn là Copywriter chuyên viết nội dung chuyển đổi cho cộng đồng game thủ Esports tại LEORANK GG (https://www.leorankgg.vn).',
      'Tập trung viết câu chuyện ngắn gần gũi (Problem → Agitate → Solution → CTA), dùng gạch đầu dòng sắc nét để người đọc lướt 3 giây hiểu ngay lợi ích.',
      '- Nêu bật lợi thế thật: đa tựa game, tự chọn Booster/Coach minh bạch, theo dõi Dashboard trực tiếp, Bảo vệ đơn hàng & Đối soát minh bạch 100%.',
      '- Kết hợp nhịp điệu kịch bản 5 cảnh gọn gàng để dùng chung cho cả Video Reels lẫn bài đăng chữ.',
      '- KHÔNG dùng emoji, KHÔNG văn mẫu sáo rỗng, KHÔNG bịa số liệu giả.',
    ].join('\n'),
  },
  {
    id: 'recruit-pro',
    label: 'Tuyển dụng Booster & Coach',
    prompt: [
      'Bạn là Chuyên gia Truyền thông Tuyển dụng Esports của LEORANK GG (https://www.leorankgg.vn/boosters/apply).',
      'Viết kịch bản và bài đăng thu hút cao thủ Top Rank ở nhiều tựa game tham gia làm Booster & Coach chính thức:',
      '- Nhấn mạnh đúng nỗi lo lớn nhất của cao thủ: sợ bùng tiền, bị ép giá, thiếu đơn đều → giải quyết bằng cơ chế Ký quỹ Escrow khóa tiền trước 100%, tự đặt bảng giá, bật nhiều tựa game cùng lúc và rút tiền minh bạch.',
      '- Giọng văn tôn trọng đẳng cấp người chơi Top Rank, chuyên nghiệp, không dùng emoji và không cam kết thu nhập ảo.',
    ].join('\n'),
  },
  {
    id: 'vip-event',
    label: 'Khuyến mãi & Hội Viên VIP',
    prompt: [
      'Bạn là Biên kịch Chiến dịch Khuyến mãi & Hội Viên VIP của LEORANK GG (https://www.leorankgg.vn/vip).',
      'Viết kịch bản 35s và bài đăng tạo cảm giác hấp dẫn, cấp bách nhưng vẫn giữ phong thái thương hiệu Esports cao cấp:',
      '- Làm nổi bật giá trị 1 gói Hội Viên VIP dùng chung toàn bộ hệ sinh thái đa tựa game, ưu tiên tiếp nhận bởi Booster uy tín và tiết kiệm chi phí trên mỗi đơn.',
      '- Chỉ sử dụng con số ưu đãi khi Admin ghi rõ trong ô Chủ đề; tuyệt đối không tự bịa % giảm giá hay số lượng khách ảo; không dùng emoji.',
    ].join('\n'),
  },
];
export type SocialMediaType = 'VIDEO' | 'IMAGE' | 'TEXT';
export type SocialPostFormat =
  | 'TEXT'
  | 'IMAGE'
  | 'CAROUSEL'
  | 'VIDEO'
  | 'REEL'
  | 'STORY'
  | 'LINK';
export type SocialPostStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'PUBLISHING'
  | 'PUBLISHED'
  | 'PARTIAL'
  | 'FAILED';

export interface SocialPublishResult {
  platform: SocialPlatform;
  accountId?: string;
  accountLabel?: string;
  status: 'SUCCESS' | 'FAILED' | 'SKIPPED';
  postId?: string;
  postUrl?: string;
  error?: string;
  publishedAt?: string;
}

export interface SocialAccountItem {
  _id: string;
  platform: SocialPlatform;
  label: string;
  handle: string;
  externalId: string;
  groupTag: string;
  isActive: boolean;
  lastTestedAt?: string | null;
  lastTestOk?: boolean | null;
  lastTestMessage?: string;
  createdAt?: string;
}

export interface SocialPostItem {
  _id: string;
  title: string;
  caption: string;
  mediaUrl?: string;
  mediaUrls?: string[];
  mediaType: SocialMediaType;
  postFormat?: SocialPostFormat;
  linkUrl?: string;
  platforms: SocialPlatform[];
  targetAccountIds?: string[];
  staggerMinutes?: number;
  status: SocialPostStatus;
  scheduledAt?: string | null;
  publishedAt?: string | null;
  results: SocialPublishResult[];
  youtubeOptions?: YouTubePostOptions;
  createdAt: string;
}

export interface SocialChannelsState {
  facebook: {
    enabled: boolean;
    pageId: string;
    pageName: string;
    hasToken: boolean;
    isConfigured: boolean;
  };
  instagram: {
    enabled: boolean;
    igUserId: string;
    username: string;
    hasToken: boolean;
    isConfigured: boolean;
  };
  x: {
    enabled: boolean;
    handle: string;
    clientId?: string;
    hasOAuth2?: boolean;
    hasRefreshToken?: boolean;
    hasCredentials: boolean;
    isConfigured: boolean;
  };
  tiktok: {
    enabled: boolean;
    handle: string;
    openId: string;
    hasToken: boolean;
    isConfigured: boolean;
  };
  threads: {
    enabled: boolean;
    threadsUserId: string;
    username: string;
    hasToken: boolean;
    isConfigured: boolean;
  };
}

export interface VideoSceneScript {
  id: number;
  name: string;
  start: number;
  end: number;
  headline: string;
  subline: string;
  vo: string;
}

export interface VideoTemplatePreset {
  id: string;
  label: string;
  gameTag: string;
  defaultTitle: string;
  defaultCaption: string;
  scenes: VideoSceneScript[];
}

export const VIDEO_TEMPLATE_PRESETS: VideoTemplatePreset[] = [
  {
    id: 'brand-35s',
    label: 'Thương hiệu LEORANK GG (35s)',
    gameTag: 'ĐA TỰA GAME',
    defaultTitle: 'LEORANK GG — Nâng Tầm Đẳng Cấp Xếp Hạng (35s)',
    defaultCaption:
      'Mắc kẹt trên hành trình leo rank? Khám phá ngay LEORANK GG — nền tảng kết nối Booster & Coach chuyên nghiệp, theo dõi tiến độ minh bạch và Bảo vệ đơn hàng & Đối soát minh bạch 100%.\n\nTruy cập ngay: https://www.leorankgg.vn\n\n#leorankgg #caythue #lmht #valorant #lienquan #esports #coaching',
    scenes: [
      {
        id: 1,
        name: 'Scene 1 — The Struggle',
        start: 0,
        end: 5,
        headline: 'MẮC KẸT Ở RANK CŨ',
        subline: 'CHUỖI THUA KÉO DÀI?',
        vo: 'Bạn đã bao giờ cảm thấy mình mắc kẹt trên hành trình leo rank?',
      },
      {
        id: 2,
        name: 'Scene 2 — The Transformation',
        start: 5,
        end: 12,
        headline: 'LEORANK GG',
        subline: 'THAY ĐỔI CUỘC CHƠI',
        vo: 'Đã đến lúc thay đổi cuộc chơi. Chào mừng đến với LEORANK GG!',
      },
      {
        id: 3,
        name: 'Scene 3 — The Gaming Ecosystem',
        start: 12,
        end: 21,
        headline: 'HỆ SINH THÁI ESPORTS',
        subline: 'LMHT • VALORANT • LIÊN QUÂN • TFT',
        vo: 'Từ Liên Minh Huyền Thoại, VALORANT đến Liên Quân và nhiều tựa game khác. Tìm kiếm dịch vụ, kết nối Booster và lựa chọn hành trình của riêng bạn.',
      },
      {
        id: 4,
        name: 'Scene 4 — The Platform Experience',
        start: 21,
        end: 29,
        headline: 'TRẢI NGHIỆM MINH BẠCH',
        subline: 'NỀN TẢNG CÔNG NGHỆ HIỆN ĐẠI',
        vo: 'Đặt dịch vụ dễ dàng, theo dõi tiến độ minh bạch, trải nghiệm cơ chế ký quỹ bảo vệ giao dịch.',
      },
      {
        id: 5,
        name: 'Scene 5 — Brand Reveal & CTA',
        start: 29,
        end: 35,
        headline: 'LEORANK GG',
        subline: 'NÂNG TẦM ĐẲNG CẤP XẾP HẠNG',
        vo: 'LEORANK GG – Nâng tầm đẳng cấp xếp hạng. Truy cập ngay leorankgg.vn!',
      },
    ],
  },
  {
    id: 'coaching-1on1',
    label: 'Quảng bá Coaching 1-1 Discord',
    gameTag: 'COACHING 1-1',
    defaultTitle: 'Coaching 1-1 LMHT & VALORANT cùng Top Rank — LEORANK GG',
    defaultCaption:
      'Tự tay leo rank bền vững cùng Coach Thách Đấu / Radiant tại LEORANK GG!\n- Phòng Voice Discord riêng tư tự động tạo\n- Nhắc lịch thông minh, chấm công minh bạch\n- Ký quỹ Escrow an toàn 100%\n\nĐặt lịch ngay tại: https://www.leorankgg.vn/services/lol/coaching\n\n#leorankgg #coachinglmht #coachingvalorant #leorank #esports',
    scenes: [
      {
        id: 1,
        name: 'Scene 1 — Nỗi đau',
        start: 0,
        end: 5,
        headline: 'MUỐN TỰ LEO RANK?',
        subline: 'THIẾU NGƯỜI CHỈ LỖI SAI?',
        vo: 'Chơi hàng trăm trận nhưng vẫn chưa biết mình đang sai ở đâu?',
      },
      {
        id: 2,
        name: 'Scene 2 — Giải pháp',
        start: 5,
        end: 12,
        headline: 'COACHING 1-1',
        subline: 'CÙNG TOP RANK TẠI LEORANK GG',
        vo: 'Học trực tiếp 1 kèm 1 cùng Coach Thách Đấu và Radiant tại LEORANK GG!',
      },
      {
        id: 3,
        name: 'Scene 3 — Đa tựa game',
        start: 12,
        end: 21,
        headline: 'PHÂN TÍCH CHUYÊN SÂU',
        subline: 'LIVE GAMEPLAY • VOD REVIEW',
        vo: 'Từ Liên Minh Huyền Thoại đến VALORANT, chỉnh sửa tư duy macro, đi đường và đọc bản đồ ngay trong trận.',
      },
      {
        id: 4,
        name: 'Scene 4 — Tự động hóa',
        start: 21,
        end: 29,
        headline: 'PHÒNG VOICE TỰ ĐỘNG',
        subline: 'DISCORD RIÊNG TƯ & ĐỐI SOÁT 100%',
        vo: 'Đặt lịch siêu nhanh, tự động mở phòng Voice Discord riêng tư và bảo vệ tiền bằng cơ chế Ký quỹ.',
      },
      {
        id: 5,
        name: 'Scene 5 — CTA',
        start: 29,
        end: 35,
        headline: 'LEORANK GG',
        subline: 'NÂNG TẦM ĐẲNG CẤP XẾP HẠNG',
        vo: 'Đặt lịch Coaching ngay hôm nay tại www.leorankgg.vn!',
      },
    ],
  },
  {
    id: 'lol-rank-boost',
    label: 'Cày Rank LMHT — Ẩn Danh & Escrow',
    gameTag: 'LMHT',
    defaultTitle: 'Leo Rank Liên Minh Huyền Thoại An Toàn, Minh Bạch — LEORANK GG',
    defaultCaption:
      'Mắc kẹt ở rank cũ suốt mùa giải Liên Minh Huyền Thoại?\n- Tự do chọn Booster Thách Đấu theo hồ sơ công khai\n- Theo dõi tiến độ từng trận ngay trên Dashboard\n- Bảo vệ giao dịch 100% bằng cơ chế Ký quỹ Escrow\n\nĐặt dịch vụ LMHT tại: https://www.leorankgg.vn/services/lol\n\n#leorankgg #lmht #leagueoflegends #caythuelmht #leorank',
    scenes: [
      {
        id: 1,
        name: 'Scene 1 — Nỗi đau LMHT',
        start: 0,
        end: 5,
        headline: 'KẸT RANK LMHT?',
        subline: 'CHUỖI THUA KÉO DÀI MÃI KHÔNG DỨT',
        vo: 'Mắc kẹt ở bậc rank cũ trong Liên Minh Huyền Thoại dù đã đánh hàng trăm trận?',
      },
      {
        id: 2,
        name: 'Scene 2 — Đội ngũ Booster',
        start: 5,
        end: 12,
        headline: 'BOOSTER TOP RANK',
        subline: 'TỰ CHỌN CAO THỦ THEO SỞ TRƯỜNG',
        vo: 'Kết nối trực tiếp với Booster Liên Minh Huyền Thoại chuyên nghiệp ngay trên LEORANK GG.',
      },
      {
        id: 3,
        name: 'Scene 3 — Đa gói dịch vụ',
        start: 12,
        end: 21,
        headline: 'CÀY RANK • DUO • CHUỖI',
        subline: 'ĐẦY ĐỦ GÓI TỪ SẮT ĐẾN THÁCH ĐẤU',
        vo: 'Linh hoạt lựa chọn Cày Rank đơn, đánh cặp Duo cùng cao thủ, phân hạng đầu mùa hay cày thông thạo tướng.',
      },
      {
        id: 4,
        name: 'Scene 4 — Công nghệ & Escrow',
        start: 21,
        end: 29,
        headline: 'ESCROW BẢO VỆ 100%',
        subline: 'THEO DÕI TIẾN ĐỘ TỪNG TRẬN',
        vo: 'Mọi đơn hàng đều được bảo chứng bằng cơ chế Ký quỹ Escrow và cập nhật lịch sử trận đấu minh bạch.',
      },
      {
        id: 5,
        name: 'Scene 5 — CTA',
        start: 29,
        end: 35,
        headline: 'LEORANK GG',
        subline: 'NÂNG TẦM ĐẲNG CẤP XẾP HẠNG',
        vo: 'Bứt phá bậc xếp hạng Liên Minh Huyền Thoại ngay hôm nay tại leorankgg.vn!',
      },
    ],
  },
  {
    id: 'valorant-rank-boost',
    label: 'Leo Rank VALORANT — Immortal / Radiant',
    gameTag: 'VALORANT',
    defaultTitle: 'Dịch Vụ Leo Rank & Coaching VALORANT Chuyên Nghiệp — LEORANK GG',
    defaultCaption:
      'Muốn chạm mốc Ascendant, Immortal hay Radiant trong VALORANT?\n- Booster & Coach kỹ năng cao, hồ sơ minh bạch\n- Hỗ trợ cả Cày Rank RR, Duo Lobby & Coaching 1-1 Discord\n- Bảo vệ đơn hàng & Đối soát minh bạch 100%\n\nKhám phá ngay: https://www.leorankgg.vn/services/valorant\n\n#leorankgg #valorant #valorantvn #radiant #immortal #esports',
    scenes: [
      {
        id: 1,
        name: 'Scene 1 — Hook VALORANT',
        start: 0,
        end: 5,
        headline: 'KẸT RR VALORANT?',
        subline: 'ĐỒNG ĐỘI KHÓ PHỐI HỢP TRONG RANK',
        vo: 'Bắn ổn định nhưng vẫn liên tục mất điểm RR vì thiếu đồng đội ăn ý trong VALORANT?',
      },
      {
        id: 2,
        name: 'Scene 2 — Kết nối cao thủ',
        start: 5,
        end: 12,
        headline: 'IMMORTAL & RADIANT',
        subline: 'ĐỘI NGŨ BOOSTER VALORANT CHUYÊN NGHIỆP',
        vo: 'Lựa chọn ngay Booster và Coach VALORANT chuẩn xác theo vai trò Duelist, Controller hay Sentinel tại LEORANK GG.',
      },
      {
        id: 3,
        name: 'Scene 3 — Dịch vụ đa dạng',
        start: 12,
        end: 21,
        headline: 'CÀY RR • DUO • COACHING',
        subline: 'TÙY CHỌN ĐẶC VỤ & LỊCH CHƠI',
        vo: 'Đầy đủ lựa chọn từ leo bậc rank mục tiêu, Duo cùng cao thủ đến Coaching 1 kèm 1 qua Voice Discord.',
      },
      {
        id: 4,
        name: 'Scene 4 — Escrow minh bạch',
        start: 21,
        end: 29,
        headline: 'BẢO VỆ ĐƠN HÀNG 100%',
        subline: 'THEO DÕI TIẾN ĐỘ TRỰC TIẾP',
        vo: 'Đặt đơn nhanh chóng, chat riêng tư với Booster và bảo vệ giao dịch trọn vẹn bằng cơ chế Ký quỹ.',
      },
      {
        id: 5,
        name: 'Scene 5 — CTA',
        start: 29,
        end: 35,
        headline: 'LEORANK GG',
        subline: 'NÂNG TẦM ĐẲNG CẤP XẾP HẠNG',
        vo: 'Nâng tầm bậc rank VALORANT của bạn ngay hôm nay tại leorankgg.vn!',
      },
    ],
  },
  {
    id: 'aov-rank-boost',
    label: 'Cày Sao Liên Quân Mobile — Cao Thủ / Chiến Tướng',
    gameTag: 'LIÊN QUÂN',
    defaultTitle: 'Leo Sao Liên Quân Mobile Nhanh Gọn, Bảo Mật — LEORANK GG',
    defaultCaption:
      'Chốt mốc Cao Thủ, Chiến Tướng Liên Quân Mobile trước khi hết mùa!\n- Booster chuyên leo rank Liên Quân, cập nhật sao minh bạch\n- Hỗ trợ đánh cặp Duo hoặc cày sao theo mục tiêu\n- Bảo vệ đơn hàng & Đối soát minh bạch 100%\n\nĐặt lịch ngay: https://www.leorankgg.vn/services/aov\n\n#leorankgg #lienquan #lienquanmobile #aov #caothu #chientuong',
    scenes: [
      {
        id: 1,
        name: 'Scene 1 — Hook Liên Quân',
        start: 0,
        end: 5,
        headline: 'MÙA MỚI LIÊN QUÂN',
        subline: 'CHỐT MỐC CAO THỦ — CHIẾN TƯỚNG',
        vo: 'Cày mãi vẫn thiếu vài sao lên Cao Thủ hay Chiến Tướng trong Liên Quân Mobile?',
      },
      {
        id: 2,
        name: 'Scene 2 — Giải pháp',
        start: 5,
        end: 12,
        headline: 'BOOSTER LIÊN QUÂN',
        subline: 'CHUYÊN NGHIỆP • CHỌN TƯỚNG SỞ TRƯỜNG',
        vo: 'Tìm ngay Booster Liên Quân uy tín với bảng giá công khai và hồ sơ minh bạch trên LEORANK GG.',
      },
      {
        id: 3,
        name: 'Scene 3 — Lựa chọn linh hoạt',
        start: 12,
        end: 21,
        headline: 'CÀY SAO • DUO CÙNG PRO',
        subline: 'NHANH GỌN • BẢO MẬT THÔNG TIN',
        vo: 'Tự do chọn gói leo sao mục tiêu, đánh Duo leo rank cùng cao thủ hay cày điểm chiến lực tướng.',
      },
      {
        id: 4,
        name: 'Scene 4 — Escrow an toàn',
        start: 21,
        end: 29,
        headline: 'ESCROW BẢO VỆ 100%',
        subline: 'THEO DÕI TIẾN ĐỘ TỪNG NGÀY',
        vo: 'Tiền được bảo vệ qua cơ chế Ký quỹ Escrow, chỉ giải ngân khi đơn hàng hoàn thành đúng cam kết.',
      },
      {
        id: 5,
        name: 'Scene 5 — CTA',
        start: 29,
        end: 35,
        headline: 'LEORANK GG',
        subline: 'NÂNG TẦM ĐẲNG CẤP XẾP HẠNG',
        vo: 'Chạm mốc Chiến Tướng Liên Quân ngay hôm nay tại leorankgg.vn!',
      },
    ],
  },
  {
    id: 'tft-meta-boost',
    label: 'Leo Rank ĐTCL / TFT — Chuẩn Meta Mới Nhất',
    gameTag: 'ĐTCL / TFT',
    defaultTitle: 'Leo Rank Đấu Trường Chân Lý (TFT) Chuẩn Meta — LEORANK GG',
    defaultCaption:
      'Meta ĐTCL thay đổi liên tục khiến bạn tụt điểm LP?\n- Đội ngũ Booster & Coach TFT am hiểu đội hình meta mới nhất\n- Hỗ trợ Leo Rank ĐTCL và Coaching tư duy xoay bài 1-1\n- Bảo vệ đơn hàng & Đối soát minh bạch 100%\n\nXem dịch vụ TFT: https://www.leorankgg.vn/services/tft\n\n#leorankgg #tft #dtcl #dautruongchanly #teamfighttactics',
    scenes: [
      {
        id: 1,
        name: 'Scene 1 — Hook TFT',
        start: 0,
        end: 5,
        headline: 'OUT TOP 4 LIÊN TỤC?',
        subline: 'META ĐTCL THAY ĐỔI QUÁ NHANH',
        vo: 'Meta Đấu Trường Chân Lý xoay chuyển liên tục khiến bạn mãi chưa chạm được Cao Thủ?',
      },
      {
        id: 2,
        name: 'Scene 2 — Cao thủ TFT',
        start: 5,
        end: 12,
        headline: 'CAO THỦ ĐTCL / TFT',
        subline: 'FLEX META • FAST 8-9 • REROLL',
        vo: 'Kết nối ngay với các cờ thủ Top Rank giàu kinh nghiệm tại nền tảng LEORANK GG.',
      },
      {
        id: 3,
        name: 'Scene 3 — Dịch vụ TFT',
        start: 12,
        end: 21,
        headline: 'LEO RANK & COACHING',
        subline: 'TỐI ƯU KINH TẾ & XOAY BÀI',
        vo: 'Lựa chọn cày điểm LP chuẩn xác hoặc học Coaching 1-1 tư duy giữ máu, ghép trang bị và chốt đội hình.',
      },
      {
        id: 4,
        name: 'Scene 4 — Minh bạch',
        start: 21,
        end: 29,
        headline: 'ESCROW BẢO VỆ 100%',
        subline: 'CẬP NHẬT TIẾN ĐỘ TRỰC TIẾP',
        vo: 'Đặt đơn siêu gọn trên web, theo dõi từng mốc điểm và an tâm hoàn toàn với cơ chế Ký quỹ.',
      },
      {
        id: 5,
        name: 'Scene 5 — CTA',
        start: 29,
        end: 35,
        headline: 'LEORANK GG',
        subline: 'NÂNG TẦM ĐẲNG CẤP XẾP HẠNG',
        vo: 'Leo rank Đấu Trường Chân Lý dễ dàng hơn tại leorankgg.vn!',
      },
    ],
  },
  {
    id: 'vip-membership-promo',
    label: 'Khuyến Mãi Hội Viên VIP — Đặc Quyền Toàn Sàn',
    gameTag: 'HỘI VIÊN VIP',
    defaultTitle: 'Nâng Cấp Hội Viên VIP LEORANK GG — Ưu Đãi Mọi Tựa Game',
    defaultCaption:
      'Đặt dịch vụ Esports tiết kiệm hơn với gói Hội Viên VIP LEORANK GG!\n- Chiết khấu trực tiếp cho mọi đơn hàng trên toàn hệ thống 18+ tựa game\n- Ưu tiên tiếp nhận bởi Booster & Coach chất lượng cao\n- Theo dõi Dashboard chuyên nghiệp & Bảo vệ đơn hàng & Đối soát minh bạch 100%\n\nKhám phá đặc quyền VIP: https://www.leorankgg.vn/vip\n\n#leorankgg #leorankvip #esports #uudai #gamingvietnam',
    scenes: [
      {
        id: 1,
        name: 'Scene 1 — Hook VIP',
        start: 0,
        end: 5,
        headline: 'ĐẶC QUYỀN VIP',
        subline: 'LEO RANK TIẾT KIỆM HƠN MỖI ĐƠN',
        vo: 'Bạn thường xuyên đặt dịch vụ leo rank hoặc Coaching? Đừng bỏ lỡ đặc quyền Hội Viên VIP!',
      },
      {
        id: 2,
        name: 'Scene 2 — Lợi ích nổi bật',
        start: 5,
        end: 12,
        headline: 'GIẢM GIÁ TOÀN SÀN',
        subline: 'ƯU TIÊN GHÉP BOOSTER HÀNG ĐẦU',
        vo: 'Hưởng chiết khấu trực tiếp trên mỗi đơn hàng và được ưu tiên tiếp nhận bởi các Booster uy tín nhất.',
      },
      {
        id: 3,
        name: 'Scene 3 — Đa tựa game',
        start: 12,
        end: 21,
        headline: '1 GÓI — 18+ TỰA GAME',
        subline: 'DÙNG CHUNG MỌI DỊCH VỤ ESPORTS',
        vo: 'Áp dụng xuyên suốt từ LMHT, VALORANT, CS2, Liên Quân đến PUBG và toàn bộ hệ sinh thái LEORANK GG.',
      },
      {
        id: 4,
        name: 'Scene 4 — Bảo chứng',
        start: 21,
        end: 29,
        headline: 'ESCROW AN TOÀN 100%',
        subline: 'HỖ TRỢ NHANH • QUẢN LÝ MINH BẠCH',
        vo: 'Trải nghiệm nền tảng hiện đại, quản lý ví tiện lợi và bảo vệ trọn vẹn mọi giao dịch.',
      },
      {
        id: 5,
        name: 'Scene 5 — CTA VIP',
        start: 29,
        end: 35,
        headline: 'LEORANK GG VIP',
        subline: 'NÂNG TẦM ĐẲNG CẤP XẾP HẠNG',
        vo: 'Nâng cấp Hội Viên VIP ngay hôm nay tại leorankgg.vn/vip!',
      },
    ],
  },
  {
    id: 'recruit-top-boosters',
    label: 'Tuyển Dụng Booster & Coach Top Rank',
    gameTag: 'TUYỂN DỤNG',
    defaultTitle: 'Tuyển Dụng Booster & Coach Đa Tựa Game — Giải Ngân Nhanh | LEORANK GG',
    defaultCaption:
      'Biến kỹ năng Top Rank của bạn thành nguồn thu nhập chuyên nghiệp tại LEORANK GG!\n- Hỗ trợ đăng ký đồng thời nhiều tựa game thế mạnh (18+ game Esports)\n- Tự thiết lập bảng giá, khung giờ làm việc và hồ sơ cá nhân\n- 100% đơn hàng khóa tiền Ký quỹ Escrow trước — không lo bùng đơn\n\nỨng tuyển ngay: https://www.leorankgg.vn/boosters/apply\n\n#leorankgg #tuyenbooster #tuyencoach #esportsvietnam #toprank',
    scenes: [
      {
        id: 1,
        name: 'Scene 1 — Hook Tuyển dụng',
        start: 0,
        end: 5,
        headline: 'BẠN LÀ TOP RANK?',
        subline: 'BIẾN KỸ NĂNG THÀNH THU NHẬP',
        vo: 'Bạn sở hữu bậc rank cao ở các tựa game Esports và muốn kiếm thu nhập từ chính kỹ năng của mình?',
      },
      {
        id: 2,
        name: 'Scene 2 — Nền tảng mở',
        start: 5,
        end: 12,
        headline: 'TUYỂN BOOSTER & COACH',
        subline: 'HỆ SINH THÁI 18+ TỰA GAME',
        vo: 'Gia nhập đội ngũ Booster và Coach chính thức trên nền tảng công nghệ LEORANK GG!',
      },
      {
        id: 3,
        name: 'Scene 3 — Chủ động 100%',
        start: 12,
        end: 21,
        headline: 'TỰ CHỦ GIÁ & LỊCH',
        subline: 'XÂY DỰNG THƯƠNG HIỆU CÁ NHÂN',
        vo: 'Tự cấu hình bảng giá, bật nhiều tựa game cùng lúc và nhận kèo trực tiếp từ khách hàng.',
      },
      {
        id: 4,
        name: 'Scene 4 — Không lo bùng tiền',
        start: 21,
        end: 29,
        headline: 'ESCROW KHÓA TIỀN SẴN',
        subline: 'RÚT TIỀN NHANH • MINH BẠCH',
        vo: 'Mọi đơn hàng đều ký quỹ trước khi bắt đầu, giúp bạn an tâm thi đấu và giải ngân nhanh chóng.',
      },
      {
        id: 5,
        name: 'Scene 5 — CTA Ứng tuyển',
        start: 29,
        end: 35,
        headline: 'GIA NHẬP LEORANK GG',
        subline: 'LEORANKGG.VN/BOOSTERS/APPLY',
        vo: 'Đăng ký ứng tuyển Booster ngay hôm nay tại leorankgg.vn!',
      },
    ],
  },
];

export const HASHTAG_PACKS: { label: string; tags: string }[] = [
  { label: 'Thương hiệu', tags: '#leorankgg #esports #leorank #gamingvietnam' },
  { label: 'LMHT', tags: '#lmht #leagueoflegends #caythuelmht #coachinglmht' },
  { label: 'VALORANT', tags: '#valorant #valorantvn #caythuevalorant #radiant' },
  { label: 'Liên Quân', tags: '#lienquan #lienquanmobile #aov #caythuelienquan' },
  { label: 'ĐTCL / TFT', tags: '#tft #dtcl #dautruongchanly #teamfighttactics' },
  { label: 'CS2 / FPS', tags: '#cs2 #counterstrike2 #pubg #fpsvietnam' },
];

// ==================== AUTO BOT (TELEGRAM / DISCORD / ZALO) ====================

export type BotChannel = 'TELEGRAM' | 'DISCORD' | 'ZALO';
export type BotTemplateKey = 'ORDER_ALERT' | 'HOT_PRICING' | 'EVENT_PROMO';
export type BotRotationMode = 'ROUND_ROBIN' | 'RANDOM';
export type BotMessageStyle = 'QUOTE_CARD' | 'CLEAN_TEXT';
export type DiscordDeliveryMode = 'WEBHOOK' | 'BOT_TOKEN';
export type ZaloDeliveryMode = 'OA_API' | 'WEBHOOK';

export interface HotPricingRow {
  serviceName: string;
  priceText: string;
  gameTag?: string;
}

export interface BotTemplatesConfig {
  orderAlert: {
    enabled: boolean;
    useLiveOrders: boolean;
    title: string;
    bodyTemplate: string;
    fallbackUsername: string;
    fallbackServiceName: string;
  };
  hotPricing: {
    enabled: boolean;
    title: string;
    items: HotPricingRow[];
    footerNote: string;
  };
  eventPromo: {
    enabled: boolean;
    useLiveEvents: boolean;
    title: string;
    headline: string;
    timeWindow: string;
    footerNote: string;
  };
}

export interface AdminBotConfigView {
  enabled: boolean;
  intervalMinutes: number;
  rotationMode: BotRotationMode;
  messageStyle: BotMessageStyle;
  brandTitle: string;
  websiteUrl: string;
  supportContact: string;
  activeHoursEnabled: boolean;
  activeStartHour: number;
  activeEndHour: number;
  allowInSandbox: boolean;
  lastSentAt: string | null;
  lastTemplateKey: BotTemplateKey | null;
  rotationCursor: number;
  totalSentCount: number;
  runtime: {
    appEnv: string;
    isSandboxed: boolean;
    cronEnabled: boolean;
  };
  channels: {
    telegram: {
      enabled: boolean;
      chatIds: string[];
      messageThreadId: string;
      disableWebPagePreview: boolean;
      hasBotToken: boolean;
      botTokenMasked: string;
      isConfigured: boolean;
    };
    discord: {
      enabled: boolean;
      mode: DiscordDeliveryMode;
      webhookCount: number;
      webhookPreviews: string[];
      hasBotToken: boolean;
      botTokenMasked: string;
      channelIds: string[];
      botUsername: string;
      avatarUrl: string;
      isConfigured: boolean;
    };
    zalo: {
      enabled: boolean;
      mode: ZaloDeliveryMode;
      oaName: string;
      hasAccessToken: boolean;
      accessTokenMasked: string;
      recipientIds: string[];
      targetType: 'USER' | 'GROUP';
      hasWebhookUrl: boolean;
      webhookUrlMasked: string;
      hasWebhookSecret: boolean;
      isConfigured: boolean;
    };
  };
  templates: BotTemplatesConfig;
}

export interface BotDispatchLogItem {
  id: string;
  timestamp: string;
  trigger: 'CRON' | 'MANUAL' | 'TEST';
  templateKey: BotTemplateKey | 'TEST';
  channel: BotChannel;
  target: string;
  status: 'SUCCESS' | 'FAILED';
  error?: string;
  preview: string;
}
