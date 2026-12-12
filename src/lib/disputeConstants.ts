export interface DisputeCategoryOption {
  code: string;
  label: string;
  shortLabel: string;
  description: string;
  placeholder: string;
  allowsAccountEdit?: boolean;
}

export const BOOSTER_DISPUTE_CATEGORIES: DisputeCategoryOption[] = [
  {
    code: 'WRONG_CREDENTIALS',
    label: 'Sai tài khoản / Mật khẩu',
    shortLabel: 'Sai TK / Mật khẩu',
    description: 'Không thể đăng nhập game do thông tin khách cung cấp bị sai hoặc đã đổi mật khẩu.',
    placeholder: 'VD: Mình nhập tài khoản/mật khẩu nhưng báo sai thông tin đăng nhập, đã nhắn tin nhưng chưa thấy khách phản hồi...',
    allowsAccountEdit: true,
  },
  {
    code: 'TWO_FACTOR_AUTH',
    label: 'Dính xác thực 2FA / Mã OTP',
    shortLabel: 'Dính mã 2FA / OTP',
    description: 'Tài khoản yêu cầu mã xác minh email/điện thoại nhưng không liên hệ được khách hàng.',
    placeholder: 'VD: Tài khoản Riot/Garena yêu cầu mã xác thực gửi về email, mình đã nhắn khung chat nhưng khách chưa gửi mã...',
    allowsAccountEdit: true,
  },
  {
    code: 'ACCOUNT_LOCKED',
    label: 'Tài khoản bị khóa / Cấm xếp hạng',
    shortLabel: 'Acc bị khóa / Cấm Rank',
    description: 'Nick đang bị khóa đăng nhập, khóa hàng chờ xếp hạng hoặc phạt hành vi từ trước.',
    placeholder: 'VD: Vừa đăng nhập vào game thì thấy tài khoản đang bị cấm đấu xếp hạng 7 ngày / phạt hàng chờ...',
    allowsAccountEdit: true,
  },
  {
    code: 'CUSTOMER_LOGIN_CONFLICT',
    label: 'Khách tự ý vào nick tranh chơi',
    shortLabel: 'Khách vào nick tranh chơi',
    description: 'Khách hàng đăng nhập vào game trong lúc Booster đang cày làm gián đoạn hoặc tụt điểm.',
    placeholder: 'VD: Mình đang trong trận hạng thì khách tự đăng nhập đẩy ra ngoài, hoặc khách tự đánh thua tụt điểm...',
    allowsAccountEdit: false,
  },
  {
    code: 'RANK_MISMATCH',
    label: 'Sai lệch Rank / Thông số đơn hàng',
    shortLabel: 'Lệch Rank / Thông số',
    description: 'Mức rank thực tế, máy chủ hoặc chế độ chơi của tài khoản không khớp với đơn đặt.',
    placeholder: 'VD: Đơn đặt từ Kim Cương 1 nhưng kiểm tra tài khoản thực tế là Bạch Kim 2 / sai máy chủ...',
    allowsAccountEdit: true,
  },
  {
    code: 'OTHER',
    label: 'Sự cố khác',
    shortLabel: 'Sự cố khác',
    description: 'Các vấn đề phát sinh khác khiến Booster không thể tiếp tục thực hiện đơn hàng.',
    placeholder: 'Mô tả chi tiết sự cố bạn gặp phải để Khách hàng và Admin nắm rõ...',
    allowsAccountEdit: true,
  },
];

export const CUSTOMER_DISPUTE_CATEGORIES: DisputeCategoryOption[] = [
  {
    code: 'DROPPED_RANK',
    label: 'Làm tụt Rank / Không đạt mục tiêu',
    shortLabel: 'Tụt Rank / Thiếu tiến độ',
    description: 'Booster đánh thua liên tiếp làm tụt bậc rank hoặc báo hoàn thành khi chưa đủ mức cam kết.',
    placeholder: 'VD: Mình đặt lên Kim Cương 1 nhưng Booster mới cày đến Kim Cương 2 đã báo xong / làm tụt điểm...',
  },
  {
    code: 'SLOW_PROGRESS',
    label: 'Tiến độ quá chậm / Không phản hồi',
    shortLabel: 'Cày chậm / Không phản hồi',
    description: 'Đã nhận đơn nhiều giờ nhưng Booster không vào cày hoặc không liên lạc được.',
    placeholder: 'VD: Booster nhận đơn từ hôm qua nhưng đến giờ chưa đánh trận nào và nhắn tin không trả lời...',
  },
  {
    code: 'BOOSTER_VIOLATION',
    label: 'Booster vi phạm điều khoản / Hành vi xấu',
    shortLabel: 'Booster vi phạm',
    description: 'Nghi ngờ sử dụng phần mềm thứ ba, phá game, chat toxic hoặc tự ý thay đổi cài đặt/vật phẩm.',
    placeholder: 'VD: Booster vào game chat toxic bị cảnh báo khóa chat / tự ý tiêu vật phẩm trong tài khoản...',
  },
  {
    code: 'WRONG_SERVICE',
    label: 'Cày sai chế độ / Sai tướng cam kết',
    shortLabel: 'Sai chế độ / Sai tướng',
    description: 'Đặt gói tướng/đặc vụ chỉ định hoặc hàng chờ riêng nhưng Booster thực hiện sai cam kết.',
    placeholder: 'VD: Mình có chọn gói đặc vụ chỉ định (Jett, Reyna) nhưng Booster toàn đánh đặc vụ khác...',
  },
  {
    code: 'OTHER',
    label: 'Khiếu nại khác',
    shortLabel: 'Khiếu nại khác',
    description: 'Các vấn đề khác cần Ban Quản Trị LeoRank hỗ trợ đối soát và phân xử.',
    placeholder: 'Mô tả chi tiết vấn đề bạn gặp phải để Admin kiểm tra và xử lý nhanh nhất...',
  },
];

export const COACHING_BOOSTER_DISPUTE_CATEGORIES: DisputeCategoryOption[] = [
  {
    code: 'STUDENT_NO_SHOW',
    label: 'Học viên vắng mặt / Không vào Voice',
    shortLabel: 'Học viên vắng mặt (No-Show)',
    description: 'Coach đã vào phòng Voice Discord đúng giờ và chờ quá 15 phút nhưng Học viên không xuất hiện.',
    placeholder: 'VD: Mình đã vào phòng Voice từ 20:00 và nhắn gọi trong chat nhưng đến 20:20 Học viên vẫn chưa vào...',
    allowsAccountEdit: false,
  },
  {
    code: 'STUDENT_LEFT_EARLY',
    label: 'Học viên thoát sớm / Dừng ngang',
    shortLabel: 'Học viên thoát sớm',
    description: 'Học viên chủ động rời phòng giữa buổi hoặc yêu cầu kết thúc trước khi đủ thời lượng gói đặt.',
    placeholder: 'VD: Hai bên mới học được 50 phút thì Học viên báo bận việc riêng và tự rời phòng Voice...',
    allowsAccountEdit: false,
  },
  {
    code: 'MISSING_VOD_OR_DISCORD',
    label: 'Chưa kết nối Discord / Thiếu VOD',
    shortLabel: 'Thiếu Discord / Link VOD',
    description: 'Học viên chưa vào phòng Voice Discord hoặc chưa gửi link Replay/VOD dù đã nhắc nhiều lần.',
    placeholder: 'VD: Đơn đặt Phân tích Replay (VOD) nhưng Học viên chưa gửi link video dù mình đã nhắn nhắc...',
    allowsAccountEdit: false,
  },
  {
    code: 'STUDENT_BEHAVIOR',
    label: 'Học viên thiếu hợp tác / Toxic',
    shortLabel: 'Thiếu hợp tác / Toxic',
    description: 'Học viên có lời lẽ xúc phạm hoặc yêu cầu dịch vụ nằm ngoài phạm vi Coaching 1-1 đã đặt.',
    placeholder: 'VD: Học viên yêu cầu mình đăng nhập tài khoản cày hộ thay vì Coaching 1-1 / có lời lẽ xúc phạm...',
    allowsAccountEdit: false,
  },
  {
    code: 'COACHING_TECH_ISSUE',
    label: 'Sự cố kỹ thuật / Lỗi mạng',
    shortLabel: 'Sự cố mạng / Âm thanh',
    description: 'Mất điện, rớt mạng hoặc lỗi Discord làm gián đoạn buổi học cần Admin hỗ trợ xác nhận lịch bù.',
    placeholder: 'VD: Mạng bị rớt giữa buổi sau 40 phút học, mình muốn chốt lịch dạy bù 80 phút còn lại...',
    allowsAccountEdit: false,
  },
  {
    code: 'OTHER',
    label: 'Sự cố Coaching khác',
    shortLabel: 'Sự cố khác',
    description: 'Các vấn đề phát sinh khác khiến Coach không thể tiếp tục buổi Coaching 1-1.',
    placeholder: 'Mô tả chi tiết sự cố gặp phải để Học viên và Admin LeoRank hỗ trợ nhanh nhất...',
    allowsAccountEdit: false,
  },
];

export const COACHING_CUSTOMER_DISPUTE_CATEGORIES: DisputeCategoryOption[] = [
  {
    code: 'COACH_NO_SHOW',
    label: 'Coach vắng mặt / Trễ hẹn > 15 phút',
    shortLabel: 'Coach vắng mặt / Trễ hẹn',
    description: 'Coach không vào phòng Voice Discord đúng giờ hẹn, đến muộn quá 15 phút hoặc không phản hồi.',
    placeholder: 'VD: Đã chốt lịch lúc 20:00, mình đã vào phòng Voice chờ tới 20:20 nhưng Coach không xuất hiện...',
  },
  {
    code: 'INSUFFICIENT_DURATION',
    label: 'Dạy thiếu giờ / Kết thúc sớm',
    shortLabel: 'Thiếu thời lượng buổi học',
    description: 'Thời lượng 2 bên học chung trong phòng Voice chưa đủ gói đã đặt nhưng Coach tự ý thoát hoặc báo xong.',
    placeholder: 'VD: Mình đặt gói 2 giờ học nhưng mới học được 45 phút Coach đã thoát phòng và bấm Hoàn thành...',
  },
  {
    code: 'COACH_AFK_OR_QUALITY',
    label: 'Treo phòng AFK / Dạy sai hình thức',
    shortLabel: 'Treo phòng AFK / Sai gói',
    description: 'Coach tắt mic/loa treo phòng, không chia sẻ màn hình, hướng dẫn qua loa hoặc sai hình thức đã đặt.',
    placeholder: 'VD: Coach tắt mic gần nửa buổi không hướng dẫn / đặt Kèm Trực Tiếp nhưng chỉ nhắn text sơ sài...',
  },
  {
    code: 'COACH_BEHAVIOR',
    label: 'Thái độ toxic / Dụ giao dịch ngoài',
    shortLabel: 'Toxic / Giao dịch ngoài',
    description: 'Coach có lời lẽ xúc phạm, thiếu chuyên nghiệp hoặc yêu cầu hủy đơn chuyển khoản riêng ngoài sàn.',
    placeholder: 'VD: Coach có thái độ chửi bới trong Voice hoặc nhắn DM bảo mình hủy đơn chuyển khoản riêng...',
  },
  {
    code: 'COACHING_TECH_ISSUE',
    label: 'Sự cố kỹ thuật / Cần đổi lịch bù',
    shortLabel: 'Lỗi mạng / Cần học bù',
    description: 'Mất mạng, lỗi mic/Discord giữa buổi hoặc 2 bên chưa thống nhất được khung giờ học bù.',
    placeholder: 'VD: Buổi học bị gián đoạn do lỗi mạng giữa chừng, mình cần Admin hỗ trợ sắp xếp học bù / hoàn phần thiếu...',
  },
  {
    code: 'OTHER',
    label: 'Khiếu nại Coaching khác',
    shortLabel: 'Khiếu nại khác',
    description: 'Các vấn đề khác cần Ban Quản Trị LeoRank đối soát log phòng Voice Discord và phân xử.',
    placeholder: 'Mô tả chi tiết vấn đề bạn gặp phải (kèm thời điểm xảy ra nếu có) để Admin xử lý nhanh nhất...',
  },
];

export function getDisputeCategoryMeta(
  category?: string,
  role?: 'BOOSTER' | 'CUSTOMER' | 'ADMIN' | string,
): DisputeCategoryOption | null {
  if (!category) return null;
  const code = category.toUpperCase().trim();
  const list =
    role === 'BOOSTER'
      ? [
          ...COACHING_BOOSTER_DISPUTE_CATEGORIES,
          ...BOOSTER_DISPUTE_CATEGORIES,
          ...COACHING_CUSTOMER_DISPUTE_CATEGORIES,
          ...CUSTOMER_DISPUTE_CATEGORIES,
        ]
      : [
          ...COACHING_CUSTOMER_DISPUTE_CATEGORIES,
          ...CUSTOMER_DISPUTE_CATEGORIES,
          ...COACHING_BOOSTER_DISPUTE_CATEGORIES,
          ...BOOSTER_DISPUTE_CATEGORIES,
        ];
  return list.find((c) => c.code === code) || null;
}

/**
 * Xác định ai là người đã mở khiếu nại (tương thích cả dữ liệu mới và cũ)
 */
export function inferDisputeOpenerRole(order: any): 'BOOSTER' | 'CUSTOMER' | 'ADMIN' {
  if (!order) return 'CUSTOMER';

  const explicitRole = order.dispute?.openedByRole;
  if (explicitRole === 'BOOSTER' || explicitRole === 'CUSTOMER' || explicitRole === 'ADMIN') {
    return explicitRole;
  }

  const boosterIdStr = order.boosterId?._id?.toString() || order.boosterId?.toString();
  const customerIdStr = order.customerId?._id?.toString() || order.customerId?.toString();
  const openedByStr = order.dispute?.openedBy?._id?.toString() || order.dispute?.openedBy?.toString();

  if (openedByStr) {
    if (boosterIdStr && openedByStr === boosterIdStr) return 'BOOSTER';
    if (customerIdStr && openedByStr === customerIdStr) return 'CUSTOMER';
  }

  // Fallback qua timeline entry gần nhất ở trạng thái DISPUTED
  if (Array.isArray(order.timeline)) {
    const lastDisputeLog = [...order.timeline].reverse().find((t: any) => t?.status === 'DISPUTED');
    const actorStr = lastDisputeLog?.actor?._id?.toString() || lastDisputeLog?.actor?.toString();
    if (actorStr) {
      if (boosterIdStr && actorStr === boosterIdStr) return 'BOOSTER';
      if (customerIdStr && actorStr === customerIdStr) return 'CUSTOMER';
    }
  }

  // Fallback nhẹ cho dữ liệu cực cũ không có actor: kiểm tra từ khóa đặc trưng của Booster báo sai pass/2FA
  const reasonLower = String(order.dispute?.reason || '').toLowerCase();
  if (
    !order.mismatch_info &&
    (reasonLower.includes('sai pass') ||
      reasonLower.includes('sai mật khẩu') ||
      reasonLower.includes('sai tk') ||
      reasonLower.includes('sai tài khoản') ||
      reasonLower.includes('2fa') ||
      reasonLower.includes('mã xác thực'))
  ) {
    return 'BOOSTER';
  }

  return 'CUSTOMER';
}

/**
 * Kiểm tra xem đơn hàng là thanh toán 100% (VD: RANK_BOOST) hay chỉ mới đặt cọc 1 phần
 */
export function isFullPaymentOrder(order: any): boolean {
  if (!order) return true;
  const serviceType = String(order.serviceType || '').toUpperCase();
  if (serviceType === 'RANK_BOOST') return true;
  if (order.payment?.final_paid) return true;

  const total = Number(order.pricing?.total_amount || 0);
  const paid = Number(order.pricing?.deposit_amount ?? total);
  if (total <= 0) return true;
  return paid >= total;
}

export interface OrderGameServiceMeta {
  gameCode: string;
  gameLabel: string;
  gameBadgeClass: string;
  serviceLabel: string;
}

const SERVICE_LABEL_MAP: Record<string, string> = {
  RANK_BOOST: 'Cày Cấp Bậc Rank',
  ELO_BOOST: 'Cày Cấp Bậc Rank',
  TIER_BOOST: 'Cày Cấp Bậc Rank',
  MATCHES: 'Đánh Thuê Theo Trận',
  NET_WINS: 'Cày Trận Thắng (Net Wins)',
  PLACEMENTS: 'Phân Hạng Đầu Mùa',
  PLACEMENT: 'Phân Hạng Đầu Mùa',
  MASTERY: 'Cày Thông Thạo Tướng',
  LEVELING: 'Cày Cấp Độ Tài Khoản',
  COACHING: 'Huấn Luyện (Coaching)',
  DUO_BOOST: 'Chơi Cùng Booster (Duo)',
  PROMOS: 'Cày Chuỗi Thăng Hạng',
};

/**
 * Trích xuất Tên Game, Màu Badge và Tên Dịch Vụ tiếng Việt chuẩn của một đơn hàng
 */
export function getOrderGameAndServiceMeta(order: any): OrderGameServiceMeta {
  const rawGame = String(
    order?.snapshot?.gameCode ||
      order?.details?.game ||
      order?.details?.gameCode ||
      order?.snapshot?.gameName ||
      order?.details?.gameName ||
      '',
  )
    .toUpperCase()
    .trim();

  let gameCode = 'LOL';
  let gameLabel = 'Liên Minh Huyền Thoại';
  let gameBadgeClass = 'bg-blue-500/15 text-blue-300 border-blue-500/35';

  if (rawGame.includes('VAL')) {
    gameCode = 'VALORANT';
    gameLabel = 'Valorant';
    gameBadgeClass = 'bg-rose-500/15 text-rose-300 border-rose-500/35';
  } else if (rawGame.includes('AOV') || rawGame.includes('LQ') || rawGame.includes('LIÊN QUÂN')) {
    gameCode = 'AOV';
    gameLabel = 'Liên Quân Mobile';
    gameBadgeClass = 'bg-amber-500/15 text-amber-300 border-amber-500/35';
  } else if (rawGame.includes('TFT') || rawGame.includes('DTCL')) {
    gameCode = 'TFT';
    gameLabel = 'Đấu Trường Chân Lý';
    gameBadgeClass = 'bg-purple-500/15 text-purple-300 border-purple-500/35';
  } else if (rawGame.includes('WILD') || rawGame.includes('TỐC CHIẾN') || rawGame === 'WR') {
    gameCode = 'WILDRIFT';
    gameLabel = 'Tốc Chiến';
    gameBadgeClass = 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35';
  } else if (rawGame.includes('LOL') || rawGame.includes('LMHT') || rawGame.includes('LEAGUE') || !rawGame) {
    gameCode = 'LOL';
    gameLabel = 'Liên Minh Huyền Thoại';
    gameBadgeClass = 'bg-blue-500/15 text-blue-300 border-blue-500/35';
  } else {
    gameCode = rawGame;
    gameLabel = order?.snapshot?.gameName || rawGame;
    gameBadgeClass = 'bg-zinc-800 text-zinc-300 border-zinc-700';
  }

  const rawServiceType = String(order?.serviceType || '').toUpperCase().trim();
  const customServiceTitle =
    order?.snapshot?.serviceName || order?.details?.service_name || '';

  let serviceLabel =
    customServiceTitle ||
    SERVICE_LABEL_MAP[rawServiceType] ||
    (order?.details?.is_matches ? 'Đánh Thuê Theo Trận' : rawServiceType || 'Dịch vụ Cày Thuê');

  // Bổ sung chế độ hàng chờ cho LMHT nếu là Cày Rank
  if (gameCode === 'LOL' && rawServiceType === 'RANK_BOOST') {
    const rawQueue = String(order?.details?.queueType || order?.details?.queue_type || '').toUpperCase();
    if (rawQueue.includes('FLEX') || rawQueue.includes('LINH')) {
      serviceLabel = `${serviceLabel} (Linh Hoạt)`;
    } else if (rawQueue.includes('SOLO') || rawQueue.includes('DON')) {
      serviceLabel = `${serviceLabel} (Đơn / Đôi)`;
    }
  }

  return {
    gameCode,
    gameLabel,
    gameBadgeClass,
    serviceLabel,
  };
}
