export interface PromoEvent {
  id: string;
  tag?: string;
  title: string;
  subtitle?: string;
  type?: string;
  badge?: string;
  timeRange?: string;
  startDate?: string;
  endDate?: string;
  discountHighlight?: string;
  description: string;
  rules?: string;
  ctaText?: string;
  ctaLink?: string;
  accentColor?: 'cyan' | 'amber' | 'purple' | 'emerald';
  bgGradient?: string;
  bannerImage?: string;
  bannerUrl?: string;
  status?: string;
  budgetTotal?: number;
  budgetSpent?: number;
  budgetRemaining?: number;
  isBudgetExhausted?: boolean;
  joinedCount?: number;
  maxSlots?: number;
  slotsRemaining?: number | null;
  isSlotsFull?: boolean;
}

export const PROMO_EVENTS: PromoEvent[] = [
  {
    id: 'aic-golden-hour',
    tag: 'AIC 2026 • SIÊU SỰ KIỆN',
    title: 'GIỜ VÀNG CÀY THUÊ - TRỢ GIÁ 15%',
    subtitle: 'Khung giờ hoàng kim kích cầu cày rank Liên Quân, LMHT, Valorant',
    badge: 'ĐANG DIỄN RA • 19:00 - 23:00',
    timeRange: '27.11 - 30.12.2026',
    discountHighlight: 'GIẢM 15% TRỰC TIẾP',
    description: 'Vào khung giờ vàng mỗi tối từ 19:00 đến 23:00, toàn bộ đơn hàng đặt cày thuê trên sàn được Admin trợ giá trực tiếp 15% từ Quỹ phát triển LeoRank.',
    rules: 'Hệ thống tự động trừ trực tiếp 15% vào tổng tiền khi bạn đặt đơn trong khung giờ vàng. Áp dụng song song với giảm giá VIP Pass.',
    ctaText: 'ĐẶT ĐƠN GIẢM 15% NGAY',
    ctaLink: '/services',
    accentColor: 'cyan',
    bgGradient: 'from-blue-900/40 via-cyan-900/30 to-purple-950/60',
    bannerImage: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&auto=format&fit=crop&q=80',
  },
  {
    id: 'top-challenger',
    tag: 'ESPORTS LEAGUE • GIẢI ĐẤU',
    title: 'ĐUA TOP THÁCH ĐẤU - THƯỞNG 10.000.000Đ',
    subtitle: 'Vinh danh cao thủ & Booster xuất sắc nhất bảng xếp hạng tháng',
    badge: 'TỔNG THƯỞNG 10 TRIỆU ĐỒNG',
    timeRange: '01.12 - 31.12.2026',
    discountHighlight: 'TOP 1 NHẬN 5.000.000Đ',
    description: 'Chương trình đua top thành tích quy mô toàn sàn. Khách hàng có chuỗi thắng cao nhất và Booster hoàn thành nhiều đơn nhất sẽ nhận thưởng tiền mặt.',
    rules: 'Top 1 nhận 5M, Top 2 nhận 3M, Top 3-5 nhận 1M. Tiền thưởng được cộng trực tiếp vào ví LeoRank và cho phép rút về ngân hàng ngay lập tức.',
    ctaText: 'XEM BẢNG XẾP HẠNG',
    ctaLink: '/vip',
    accentColor: 'amber',
    bgGradient: 'from-amber-950/50 via-yellow-950/30 to-zinc-950/70',
    bannerImage: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=1200&auto=format&fit=crop&q=80',
  },
  {
    id: 'newbie-gift',
    tag: 'CHÀO BẠN MỚI • TÂN THỦ',
    title: 'QUÀ TÂN THỦ - TẶNG 50.000Đ ĐƠN ĐẦU TIÊN',
    subtitle: 'Trợ cấp làm quen hệ thống Escrow cày thuê số 1 Việt Nam',
    badge: 'TẶNG VOUCHER 50.000Đ',
    timeRange: 'DÀI HẠN • TOÀN SÀN',
    discountHighlight: 'VOUCHER TRỢ GIÁ 50K',
    description: 'Khách hàng mới tạo tài khoản và hoàn tất nạp ví lần đầu sẽ được hệ thống tự động gửi tặng mã giảm giá trị giá 50.000đ vào kho voucher.',
    rules: 'Mỗi tài khoản và số điện thoại được nhận ưu đãi 1 lần. Áp dụng cho mọi dịch vụ cày rank có giá trị từ 100.000đ trở lên.',
    ctaText: 'NHẬN 50.000Đ NGAY',
    ctaLink: '/services',
    accentColor: 'purple',
    bgGradient: 'from-purple-950/50 via-fuchsia-950/30 to-zinc-950/70',
    bannerImage: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=1200&auto=format&fit=crop&q=80',
  },
  {
    id: 'cashback-deposit',
    tag: 'TRI ÂN KHÁCH HÀNG • HOÀN TIỀN',
    title: 'SIÊU HOÀN TIỀN 10% KHI NẠP VÍ VIETQR',
    subtitle: 'Nạp ví tức thì qua mã QR 24/7 - Nhận thêm 10% giá trị nạp',
    badge: 'TẶNG 10% VÀO SỐ DƯ VÍ',
    timeRange: 'ÁP DỤNG THỨ 6, 7 & CN',
    discountHighlight: 'CỘNG THÊM 10% VÍ',
    description: 'Chương trình trợ giá cuối tuần: Khi thực hiện nạp ví từ 500.000đ qua cổng thanh toán tự động VietQR, hệ thống sẽ tự động cộng thêm 10% tiền thưởng vào ví.',
    rules: 'Tối đa hoàn 200.000đ/giao dịch. Tiền thưởng được sử dụng để thanh toán toàn bộ dịch vụ cày rank trên nền tảng.',
    ctaText: 'NẠP VÍ NHẬN 10% NGAY',
    ctaLink: '/wallet',
    accentColor: 'emerald',
    bgGradient: 'from-emerald-950/50 via-teal-950/30 to-zinc-950/70',
    bannerImage: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&auto=format&fit=crop&q=80',
  },
];

let cachedEvents: PromoEvent[] | null = null;
let inFlightPromise: Promise<PromoEvent[]> | null = null;

/**
 * Lấy danh sách sự kiện từ API với cơ chế in-memory caching
 * Giúp tránh việc PromotionalEventModal và EventsSection gọi 2 request trùng lặp
 */
export async function getPublicEvents(forceRefresh = false): Promise<PromoEvent[]> {
  if (!forceRefresh && cachedEvents) {
    return cachedEvents;
  }

  if (!forceRefresh && inFlightPromise) {
    return inFlightPromise;
  }

  inFlightPromise = (async () => {
    try {
      const res = await fetch('/api/public/events', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          cachedEvents = json.data;
          return json.data;
        }
      }
    } catch {
      // Fallback
    } finally {
      inFlightPromise = null;
    }

    cachedEvents = PROMO_EVENTS;
    return PROMO_EVENTS;
  })();

  return inFlightPromise;
}

export function invalidateEventsCache() {
  cachedEvents = null;
  inFlightPromise = null;
}

/**
 * Tra cứu chi tiết 1 sự kiện theo ID (kể cả sự kiện đang Tạm dừng / ENDED khi mở từ thông báo)
 */
export async function getPublicEventById(eventId: string): Promise<PromoEvent | null> {
  if (!eventId) return null;
  try {
    const res = await fetch(`/api/public/events/${encodeURIComponent(eventId)}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const json = await res.json();
      if (json?.success && json.data) {
        return json.data as PromoEvent;
      }
    }
  } catch {
    // Ignore network fallback
  }
  return null;
}
