/**
 * Utility chuẩn hóa hiển thị trạng thái đơn hàng (Order Status) sang tiếng Việt rõ ràng,
 * tránh hiển thị raw enum như DISPUTED, IN_PROGRESS, PAID gây khó hiểu cho người dùng.
 */

export interface OrderStatusConfig {
  label: string;
  style: string;
  badgeBg: string;
  textColor: string;
  borderColor: string;
}

export function getOrderStatusInfo(
  status?: string,
  hasBooster?: boolean,
  serviceType?: string
): OrderStatusConfig {
  const s = (status || '').toUpperCase().trim();
  const isCoaching = (serviceType || '').toUpperCase().trim() === 'COACHING';
  switch (s) {
    case 'AWAITING_QUOTE':
      return {
        label: 'Chờ báo giá',
        style: 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/30',
        badgeBg: 'bg-cyan-500/15',
        textColor: 'text-cyan-300',
        borderColor: 'border-cyan-500/35',
      };
    case 'QUOTE_SUBMITTED':
      return {
        label: 'Chờ khách duyệt giá',
        style: 'bg-amber-500/15 text-amber-300 border border-amber-500/35',
        badgeBg: 'bg-amber-500/15',
        textColor: 'text-amber-300',
        borderColor: 'border-amber-500/40',
      };
    case 'QUOTE_REJECTED':
      return {
        label: 'Từ chối báo giá',
        style: 'bg-zinc-800 text-zinc-400 border border-zinc-700',
        badgeBg: 'bg-zinc-800',
        textColor: 'text-zinc-400',
        borderColor: 'border-zinc-700',
      };
    case 'IN_PROGRESS':
    case 'IN_PROCESS':
      return {
        label: isCoaching ? 'Đang Coaching...' : 'Đang cày...',
        style: 'bg-blue-500/10 text-blue-400 border border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.2)]',
        badgeBg: 'bg-blue-500/15',
        textColor: 'text-blue-400',
        borderColor: 'border-blue-500/30',
      };
    case 'DISPUTED':
      return {
        label: 'Khiếu nại',
        style: 'bg-rose-500/10 text-rose-400 border border-rose-500/20 shadow-[0_0_15px_rgba(244,63,94,0.2)]',
        badgeBg: 'bg-rose-500/15',
        textColor: 'text-rose-400',
        borderColor: 'border-rose-500/30',
      };
    case 'RANK_MISMATCH':
      return {
        label: 'Sai lệch Rank',
        style: 'bg-orange-500/10 text-orange-400 border border-orange-500/30 shadow-[0_0_15px_rgba(249,115,22,0.2)]',
        badgeBg: 'bg-orange-500/15',
        textColor: 'text-orange-400',
        borderColor: 'border-orange-500/40',
      };
    case 'APPROVED':
      return {
        label: 'Đã nhận đơn',
        style: 'bg-purple-500/10 text-purple-400 border border-purple-500/20 shadow-[0_0_15px_rgba(168,85,247,0.2)]',
        badgeBg: 'bg-purple-500/15',
        textColor: 'text-purple-400',
        borderColor: 'border-purple-500/30',
      };
    case 'PAID':
      return {
        label: hasBooster ? 'Đang chờ Booster' : 'Đang chờ Booster',
        style: 'bg-amber-500/10 text-amber-400 border border-amber-500/30 shadow-[0_0_15px_rgba(245,158,11,0.15)]',
        badgeBg: 'bg-amber-500/15',
        textColor: 'text-amber-400',
        borderColor: 'border-amber-500/30',
      };
    case 'COMPLETED':
      return {
        label: 'Hoàn thành',
        style: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.2)]',
        badgeBg: 'bg-emerald-500/15',
        textColor: 'text-emerald-400',
        borderColor: 'border-emerald-500/30',
      };
    case 'SETTLED':
      return {
        label: 'Đã quyết toán',
        style: 'bg-green-500/10 text-green-400 border border-green-500/20',
        badgeBg: 'bg-green-500/15',
        textColor: 'text-green-400',
        borderColor: 'border-green-500/30',
      };
    case 'CANCELLED':
      return {
        label: 'Đã hủy',
        style: 'bg-zinc-800 text-zinc-400 border border-zinc-700',
        badgeBg: 'bg-zinc-800',
        textColor: 'text-zinc-400',
        borderColor: 'border-zinc-700',
      };
    case 'REFUNDED':
      return {
        label: 'Đã hoàn tiền',
        style: 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20',
        badgeBg: 'bg-cyan-500/15',
        textColor: 'text-cyan-400',
        borderColor: 'border-cyan-500/30',
      };
    case 'REJECTED':
      return {
        label: 'Đã từ chối',
        style: 'bg-red-500/10 text-red-400 border border-red-500/20',
        badgeBg: 'bg-red-500/15',
        textColor: 'text-red-400',
        borderColor: 'border-red-500/30',
      };
    case 'PENDING_PAYMENT':
      return {
        label: 'Chờ thanh toán',
        style: 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20',
        badgeBg: 'bg-yellow-500/15',
        textColor: 'text-yellow-400',
        borderColor: 'border-yellow-500/30',
      };
    default:
      return {
        label: s.replace(/_/g, ' ') || 'Không xác định',
        style: 'bg-zinc-800 text-zinc-400 border border-zinc-700',
        badgeBg: 'bg-zinc-800',
        textColor: 'text-zinc-400',
        borderColor: 'border-zinc-700',
      };
  }
}

/**
 * Format tên dịch vụ cày thuê sang tiếng Việt chuẩn và thân thiện,
 * tránh hiển thị raw enum như RANK_BOOST, NET_WINS gây khó hiểu.
 */
export function formatServiceNameVi(serviceType?: string, details?: any): string {
  if (details?.is_matches) {
    return 'Cày Theo Số Trận Thắng';
  }
  if (details?.is_placements) {
    return 'Phân Hạng Đầu Mùa';
  }
  if (details?.is_point_boost || details?.calc_mode === 'BY_LP' || details?.calc_mode === 'BY_STAR' || details?.segment) {
    const unit = String(details?.unit || '').toUpperCase();
    const game = String(details?.game || details?.gameCode || '').toUpperCase();
    const isAov =
      unit === 'SAO' ||
      Boolean(details?.is_odd_star) ||
      ['AOV', 'LIENQUAN', 'LQM', 'ARENA_OF_VALOR'].includes(game);
    const isValorant =
      unit === 'RR' ||
      ['VALORANT', 'VAL'].includes(game);
    if (isAov) {
      return details?.is_odd_star
        ? 'Cày Theo Số Sao (Liên Quân)'
        : 'Cày Sao Cao Thủ / Chiến Tướng';
    }
    if (isValorant) {
      return 'Cày Điểm RR (Immortal / Radiant)';
    }
    return 'Cày Điểm LP Cao Thủ / Thách Đấu';
  }
  if (!serviceType) return 'Dịch vụ Cày Thuê';
  const clean = serviceType.toUpperCase().replace(/[-\s]/g, '_');
  const map: Record<string, string> = {
    MATCHES: 'Cày Theo Số Trận Thắng',
    RANK_BOOST: 'Cày Cấp Bậc Rank',
    NET_WINS: 'Cày Trận Thắng (Net Wins)',
    PROMOTION: 'Chuỗi Thăng Hạng',
    PLACEMENTS: 'Phân Hạng Đầu Mùa',
    CHAMPION_RANK: 'Cày Rank Theo Tướng',
    TOP_TUONG: 'Cày Top Tướng',
    AOV_TOP_TUONG: 'Cày Top Tướng',
    MASTERY: 'Thông Thạo Tướng',
    CHAMPION_MASTERY: 'Thông Thạo Tướng',
    POINT_BOOST: 'Cày Điểm LP Cao Thủ / Thách Đấu',
    COACHING: 'Huấn Luyện Coaching 1-1',
    LEVELING: 'Cày Cấp Độ (Level)',
    ONBET: 'Cày Kèo Thắng Thua (Onbet)',
  };
  return map[clean] || serviceType.replace(/_/g, ' ');
}

/**
 * Format hình thức Coaching 1-1 sang tiếng Việt rõ ràng, tránh hiện raw enum như LIVE_COACHING.
 */
export function formatCoachingTypeVi(coachingType?: string, coachingTypeLabel?: string): string {
  if (coachingTypeLabel && coachingTypeLabel.trim() && !/^[A-Z0-9_]+$/.test(coachingTypeLabel.trim())) {
    return coachingTypeLabel.trim();
  }
  const clean = (coachingType || '').toUpperCase().trim();
  const map: Record<string, string> = {
    LIVE_COACHING: 'Kèm Trực Tiếp (Live)',
    VOD_REVIEW: 'Phân Tích Replay (VOD)',
    DUO_COACHING: 'Thực Chiến Cùng Coach',
    CUSTOM_ROADMAP: 'Soi Hồ Sơ & Sửa Lỗi Tổng Thể',
  };
  return map[clean] || (coachingType ? coachingType.replace(/_/g, ' ') : 'Coaching 1-1');
}
