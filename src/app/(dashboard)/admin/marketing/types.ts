export type SocialPlatform = 'FACEBOOK' | 'INSTAGRAM' | 'X' | 'TIKTOK' | 'THREADS';
export type SocialMediaType = 'VIDEO' | 'IMAGE' | 'TEXT';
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
  mediaType: SocialMediaType;
  platforms: SocialPlatform[];
  targetAccountIds?: string[];
  staggerMinutes?: number;
  status: SocialPostStatus;
  scheduledAt?: string | null;
  publishedAt?: string | null;
  results: SocialPublishResult[];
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
      'Mắc kẹt trên hành trình leo rank? Khám phá ngay LEORANK GG — nền tảng kết nối Booster & Coach chuyên nghiệp, theo dõi tiến độ minh bạch và bảo vệ giao dịch bằng cơ chế Ký Quỹ Escrow 100%.\n\nTruy cập ngay: https://www.leorankgg.vn\n\n#leorankgg #caythue #lmht #valorant #lienquan #esports #coaching',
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
        subline: 'DISCORD RIÊNG TƯ & ESCROW 100%',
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
];

export const HASHTAG_PACKS: { label: string; tags: string }[] = [
  { label: 'Thương hiệu', tags: '#leorankgg #esports #leorank #gamingvietnam' },
  { label: 'LMHT', tags: '#lmht #leagueoflegends #caythuelmht #coachinglmht' },
  { label: 'VALORANT', tags: '#valorant #valorantvn #caythuevalorant #radiant' },
  { label: 'Liên Quân', tags: '#lienquan #lienquanmobile #aov #caythuelienquan' },
];
