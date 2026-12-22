'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ShieldCheck, HelpCircle, BookOpen } from 'lucide-react';

interface FaqItem {
  q: string;
  a: string;
}

interface ServiceGuideCopy {
  questionTitle: (gameName: string) => string;
  directAnswer: (gameName: string) => string;
  steps: Array<{ title: string; desc: (gameName: string) => string }>;
  faqs: (gameName: string, isAov: boolean) => FaqItem[];
}

const SERVICE_GUIDE_MAP: Record<string, ServiceGuideCopy> = {
  'rank-boost': {
    questionTitle: (g) => `Dịch vụ cày thuê Rank ${g} giá bao nhiêu và đặt thế nào?`,
    directAnswer: (g) =>
      `Tại LEORANK, giá cày thuê Rank ${g} được tính tự động theo chặng từ bậc hiện tại đến bậc mong muốn và hệ số điểm cộng mỗi ván. Tiền đơn hàng được tạm giữ qua ví ký quỹ Escrow và chỉ giải ngân cho Booster sau khi hoàn thành đúng mục tiêu.`,
    steps: [
      {
        title: '1. Chọn Bậc Rank & Hệ Số',
        desc: (g) => `Chọn bậc Rank ${g} hiện tại, bậc đích và mức điểm cộng để xem tổng chi phí minh bạch theo thời gian thực.`,
      },
      {
        title: '2. Chỉ Định Booster & Tùy Chọn',
        desc: () => 'Chọn Booster theo đánh giá thực tế hoặc ghép nhanh tự động; hỗ trợ Duo, đặt lịch cấm chơi và cày siêu tốc.',
      },
      {
        title: '3. Bảo Vệ Thanh Toán Escrow',
        desc: () => 'Số dư được giữ tạm trên hệ thống trong suốt quá trình cày, hỗ trợ theo dõi lịch sử trận đấu và đối soát hoàn tiền.',
      },
    ],
    faqs: (g, isAov) => [
      {
        q: `Cách tính giá cày Rank ${g} trên LeoRank như thế nào?`,
        a: isAov
          ? 'Hệ thống cộng dồn đơn giá từng bậc từ Đồng III đến Chiến Tướng/Huyền Thoại, hiển thị rõ phí nền tảng trước khi bạn xác nhận đặt đơn.'
          : `Hệ thống tính tổng chi phí từng chặng Rank ${g} kết hợp hệ số điểm cộng (LP/RR) và các tùy chọn mở rộng bạn chọn.`,
      },
      {
        q: `Tôi có thể theo dõi tiến độ cày Rank ${g} theo từng trận không?`,
        a: 'Có. Trong trang chi tiết đơn hàng, bạn có thể xem tiến độ bậc rank, lịch sử từng trận thắng/thua và nhắn tin trực tiếp với Booster.',
      },
    ],
  },
  'star-boost': {
    questionTitle: (g) => `Cày Sao Cao Thủ & Chiến Tướng ${g} hoạt động ra sao?`,
    directAnswer: (g) =>
      `Gói Cày Sao ${g} cho phép bạn đặt chính xác số Sao muốn tăng thêm (từ 1 Sao trở lên) ở mốc Cao Thủ, Đại Cao Thủ hoặc Chiến Tướng. Hệ thống cộng dồn đơn giá theo từng mốc Sao thực tế và cập nhật từng trận ngay trên trang đơn hàng.`,
    steps: [
      {
        title: '1. Nhập Số Sao Hiện Tại & Mục Tiêu',
        desc: () => 'Chọn số Sao đang có và số Sao cần cày thêm để hệ thống tự động tính bậc đích dự kiến.',
      },
      {
        title: '2. Chọn Tướng Hoặc Duo Cùng Booster',
        desc: () => 'Có thể chọn cày cùng Booster (Duo) không cần giao mật khẩu hoặc đặt lịch giờ chơi tránh trùng giờ bạn online.',
      },
      {
        title: '3. Đối Soát Sao Từng Trận Minh Bạch',
        desc: () => 'Mỗi trận thắng/thua đều ghi nhận số Sao biến động rõ ràng, đảm bảo đủ tổng Sao cam kết mới giải ngân.',
      },
    ],
    faqs: (g) => [
      {
        q: `Cày Sao ${g} khác gì với gói Cày Cấp Bậc (Rank Boost)?`,
        a: 'Cày Sao dành riêng cho các mốc Cao Thủ trở lên cần tính chính xác theo từng Sao lẻ, trong khi Rank Boost tính theo từng bậc rank tiêu chuẩn.',
      },
      {
        q: 'Nếu trận đấu bị thua và tụt Sao thì tính thế nào?',
        a: 'Booster phải tự đánh bù lại số Sao bị tụt để đạt đúng tổng số Sao mục tiêu ban đầu mà bạn không phải trả thêm phí.',
      },
    ],
  },
  'net-wins': {
    questionTitle: (g) => `Gói cày Trận Thắng (Net Wins) ${g} được tính như thế nào?`,
    directAnswer: (g) =>
      `Cày Trận Thắng (Net Wins) ${g} tính theo hiệu số trận thắng ròng (Thắng trừ Thua) tại bậc rank hiện tại của bạn. Nếu Booster để thua 1 trận, Booster sẽ phải đánh bù thêm 1 trận thắng để đảm bảo đúng số trận thắng ròng đã đặt.`,
    steps: [
      {
        title: '1. Chọn Bậc Rank & Số Trận Thắng Ròng',
        desc: (g) => `Xác định bậc rank ${g} hiện tại và số lượng trận thắng ròng (1–20 trận) muốn tăng thêm.`,
      },
      {
        title: '2. Kiểm Soát Hiệu Số Thắng / Thua',
        desc: () => 'Ví dụ bạn đặt 5 Net Wins và Booster thắng 6 thua 1 thì hiệu số vẫn đủ +5 trận thắng ròng đúng cam kết.',
      },
      {
        title: '3. Nghiệm Thu Theo Lịch Sử Trận Đấu',
        desc: () => 'Toàn bộ KDA và kết quả từng ván được lưu trong lịch sử đơn để bạn đối chiếu trước khi hoàn tất.',
      },
    ],
    faqs: (g) => [
      {
        q: `Net Wins ${g} khác gì so với cày theo bậc Rank?`,
        a: 'Net Wins không cam kết nhảy bậc cố định mà cam kết số trận thắng ròng dương, phù hợp khi bạn muốn tích lũy điểm hoặc cải thiện chuỗi thắng.',
      },
      {
        q: 'Đang cày Net Wins mà lên bậc rank mới thì sao?',
        a: 'Booster vẫn tiếp tục đánh đủ số trận thắng ròng còn lại theo đơn bạn đã thanh toán ban đầu.',
      },
    ],
  },
  placements: {
    questionTitle: (g) => `Cày 5 trận Phân Hạng đầu mùa ${g} có lợi ích gì?`,
    directAnswer: (g) =>
      `Gói Phân Hạng đầu mùa (Placements) ${g} giúp bạn hoàn thành các trận đầu mùa với tỷ lệ thắng cao nhằm giữ hoặc tối ưu bậc rank khởi đầu dựa trên MMR mùa trước. Bạn có thể chọn chơi đơn cùng Booster (Duo) hoặc giao tài khoản bảo mật.`,
    steps: [
      {
        title: '1. Chọn Rank Mùa Trước & Số Trận',
        desc: () => 'Hệ thống tự động điều chỉnh đơn giá theo mức rank mùa trước để khớp độ khó hàng chờ đầu mùa.',
      },
      {
        title: '2. Tối Ưu Tỷ Lệ Thắng Đầu Mùa',
        desc: (g) => `Booster ${g} tập trung thắng tối đa số trận phân hạng để tài khoản chốt rank khởi đầu thuận lợi nhất.`,
      },
      {
        title: '3. Nhận Kết Quả & Đối Soát An Toàn',
        desc: () => 'Theo dõi từng trận phân hạng theo thời gian thực và được bảo vệ thanh toán qua Escrow.',
      },
    ],
    faqs: (g) => [
      {
        q: `Tôi cần chuẩn bị gì trước khi đặt phân hạng ${g}?`,
        a: 'Bạn chỉ cần chọn đúng bậc rank mùa trước (nếu có), nhập thông tin tài khoản hoặc chọn chế độ Duo để không cần chia sẻ mật khẩu.',
      },
      {
        q: 'Nếu không đạt số trận thắng như kỳ vọng thì xử lý ra sao?',
        a: 'Với gói Phân Hạng, Booster cam kết hoàn thành đủ số trận theo chất lượng chuyên môn cao nhất và báo cáo đầy đủ lịch sử trận.',
      },
    ],
  },
  promotion: {
    questionTitle: (g) => `Cày Chuỗi Thăng Hạng ${g} hoạt động như thế nào?`,
    directAnswer: (g) =>
      `Dịch vụ Cày Chuỗi Thăng Hạng ${g} hỗ trợ bạn vượt qua các trận quyết định để chính thức lên bậc rank kế tiếp. Phù hợp với người chơi đang kẹt chuỗi hoặc bận không thể tự đánh các ván quyết định.`,
    steps: [
      {
        title: '1. Chọn Bậc Chuỗi Đang Đứng',
        desc: () => 'Chọn bậc rank hiện tại và xác nhận tình trạng chuỗi thăng hạng của tài khoản.',
      },
      {
        title: '2. Booster Hoàn Thành Chuỗi An Toàn',
        desc: () => 'Booster vào trận tập trung cao độ, hỗ trợ tùy chọn vị trí hoặc tướng tủ theo yêu cầu.',
      },
      {
        title: '3. Xác Nhận Lên Bậc & Giải Ngân',
        desc: () => 'Chỉ khi tài khoản chính thức lên bậc mục tiêu thì đơn hàng mới được tính hoàn thành.',
      },
    ],
    faqs: () => [
      {
        q: 'Nếu đánh rớt chuỗi lần đầu thì có mất thêm phí không?',
        a: 'Không. Booster có trách nhiệm đánh lại đủ điểm và vượt qua chuỗi lên đúng bậc mục tiêu đã cam kết.',
      },
      {
        q: 'Tôi có thể đặt kèm tùy chọn tướng hoặc vị trí không?',
        a: 'Có. Bạn có thể chọn thêm vị trí sở trường và tối đa 3 tướng ưu tiên ngay tại bảng cấu hình.',
      },
    ],
  },
  'champion-mastery': {
    questionTitle: (g) => `Cày Thông Thạo Tướng ${g} mất bao lâu và tính giá thế nào?`,
    directAnswer: (g) =>
      `Gói Cày Thông Thạo Tướng ${g} giúp bạn nâng cấp điểm thông thạo và Dấu Ấn Thông Thạo (từ Cấp 1 đến Cấp 10+) cho vị tướng yêu thích. Giá được tính theo từng cấp thông thạo mong muốn mà không ảnh hưởng đến trải nghiệm leo rank của bạn.`,
    steps: [
      {
        title: '1. Chọn Tướng & Cấp Thông Thạo Mục Tiêu',
        desc: () => 'Chọn vị tướng cần cày, cấp thông thạo hiện tại và cấp mục tiêu muốn đạt được.',
      },
      {
        title: '2. Cày Điểm Thông Thạo & Dấu Ấn S/S-',
        desc: () => 'Booster chuyên tướng đánh tối ưu chỉ số KDA, farm và sát thương để tích điểm thông thạo nhanh nhất.',
      },
      {
        title: '3. Cập Nhật Tiến Độ Từng Trận',
        desc: () => 'Theo dõi lịch sử trận đấu với tướng chỉ định và nghiệm thu khi đạt đúng cấp thông thạo.',
      },
    ],
    faqs: () => [
      {
        q: 'Cày Thông Thạo Tướng có yêu cầu sẵn Tinh Hoa Lam hoặc Mảnh Tướng không?',
        a: 'Bạn cần sở hữu sẵn vị tướng muốn cày và đủ điều kiện nâng cấp thông thạo trong tài khoản (nếu hệ thống game yêu cầu).',
      },
      {
        q: 'Booster có đánh chế độ Xếp Hạng khi cày Thông Thạo không?',
        a: 'Mặc định Booster cày ở chế độ Thường/Draft phù hợp để tránh ảnh hưởng điểm Rank, trừ khi bạn có ghi chú riêng.',
      },
    ],
  },
  arena: {
    questionTitle: (g) => `Dịch vụ cày Chế Độ Võ Đài (Arena) ${g} gồm những gì?`,
    directAnswer: (g) =>
      `Gói Cày Võ Đài (Arena) ${g} giúp bạn tích lũy điểm xếp hạng Võ Đài (Gladiator Points) hoặc cày chuỗi Top 1–4 nhanh chóng để mở khóa danh hiệu và phần thưởng sự kiện. Bạn có thể chọn chơi Duo 2 người cùng Booster.`,
    steps: [
      {
        title: '1. Chọn Mức Điểm Võ Đài Hoặc Số Trận Top',
        desc: () => 'Cấu hình số điểm Gladiator hoặc số trận thắng Top trong chế độ Võ Đài (2v2v2v2).',
      },
      {
        title: '2. Chơi Đơn Hoặc Duo Cặp 2 Người',
        desc: () => 'Có thể chọn Duo trực tiếp cùng Booster để phối hợp đội hình Lõi Nâng Cấp (Augments) mạnh nhất.',
      },
      {
        title: '3. Nghiệm Thu Điểm Võ Đài Thực Tế',
        desc: () => 'Đối chiếu lịch sử trận Võ Đài và giải ngân an toàn sau khi đạt đủ mục tiêu.',
      },
    ],
    faqs: () => [
      {
        q: 'Chế độ Võ Đài (Arena) có hỗ trợ chơi Duo 2 người cùng Booster không?',
        a: 'Có. Võ Đài là chế độ 2 người một đội nên bạn hoàn toàn có thể chọn tùy chọn Duo để đánh cặp trực tiếp với Booster.',
      },
      {
        q: 'Kết quả Top 1–4 trong Võ Đài được ghi nhận ra sao?',
        a: 'Mỗi trận đạt Top theo quy định của chế độ Võ Đài sẽ cộng điểm trực tiếp vào tiến độ đơn hàng của bạn.',
      },
    ],
  },
  leveling: {
    questionTitle: (g) => `Cày Cấp Độ Tài Khoản (Leveling) ${g} mất bao lâu?`,
    directAnswer: (g) =>
      `Dịch vụ Cày Level ${g} giúp tài khoản mới nhanh chóng đạt mốc cấp độ mở khóa đấu Xếp Hạng (Level 30 đối với LMHT hoặc Level 20 đối với Valorant). Booster cày tay 100%, không dùng bot hay phần mềm tự động gây khóa tài khoản.`,
    steps: [
      {
        title: '1. Nhập Level Hiện Tại & Level Đích',
        desc: () => 'Kiểm tra tự động Level hiện tại qua Riot ID và chọn mốc Level cần đạt (tối đa mốc mở khóa Rank).',
      },
      {
        title: '2. Booster Cày Tay Tích Lũy Kinh Nghiệm',
        desc: () => 'Tối ưu thời gian cày bằng các trận đấu nhanh và hoàn thành nhiệm vụ ngày để lên cấp đều đặn.',
      },
      {
        title: '3. Mở Khóa Xếp Hạng & Bàn Giao',
        desc: () => 'Khi tài khoản đạt đúng cấp độ cam kết, bạn kiểm tra lại tài khoản trước khi xác nhận hoàn thành.',
      },
    ],
    faqs: () => [
      {
        q: 'Cày Level có dùng XP Boost trong tài khoản không?',
        a: 'Nếu tài khoản của bạn có sẵn XP Boost thì tốc độ lên cấp sẽ nhanh hơn; Booster tuyệt đối không tự ý tiêu RP/VP khi chưa được phép.',
      },
      {
        q: 'Tôi có bị khóa nick vì cày Level tự động không?',
        a: 'Không. LEORANK nghiêm cấm bot/script tự động; 100% đơn Leveling được Booster đánh tay thật.',
      },
    ],
  },
  coaching: {
    questionTitle: (g) => `Coaching 1-1 leo rank ${g} khác gì so với cày thuê?`,
    directAnswer: (g) =>
      `Coaching 1-1 ${g} là hình thức học trực tiếp cùng Booster trình độ cao qua Discord/Live hoặc phân tích Replay (VOD Review) để tự nâng cao kỹ năng, thay vì giao tài khoản cho người khác đánh hộ.`,
    steps: [
      {
        title: '1. Chọn Hình Thức Live Hoặc Phân Tích VOD',
        desc: () => 'Chọn số giờ học (theo giờ), nhập Discord ID và nội dung bạn muốn cải thiện (đi đường, macro, kê tâm...).',
      },
      {
        title: '2. Ghép Lịch Học 1-1 Với Booster',
        desc: () => 'Booster liên hệ qua phòng chat đơn hàng và Discord để chốt khung giờ hướng dẫn trực tiếp.',
      },
      {
        title: '3. Tổng Kết Lộ Trình & Nghiệm Thu',
        desc: () => 'Sau buổi học và nhận bộ ghi chú cải thiện kỹ năng, bạn xác nhận hoàn thành để giải ngân học phí.',
      },
    ],
    faqs: (g) => [
      {
        q: `Học Coaching ${g} có cần đưa tài khoản cho Booster không?`,
        a: 'Hoàn toàn không. Bạn giữ 100% tài khoản, chỉ cần chia sẻ màn hình hoặc gửi replay trận đấu qua Discord để Booster phân tích.',
      },
      {
        q: 'Một buổi Coaching thường kéo dài bao lâu?',
        a: 'Bạn có thể đặt linh hoạt từ 1 giờ trở lên tùy theo nhu cầu kiểm tra kỹ năng đầu vào hoặc kèm chiến thuật chuyên sâu.',
      },
    ],
  },
};

export default function ServiceSeoGuideAndFaq({
  gameId,
  gameName,
  serviceSlug,
  serviceName,
}: {
  gameId: string;
  gameName: string;
  serviceSlug?: string;
  serviceName?: string;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const isAov = gameId.toLowerCase() === 'aov';
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.leorankgg.vn').replace(/\/+$/, '');
  const slugKey = (serviceSlug || 'rank-boost').toLowerCase();
  const displayServiceTitle =
    slugKey === 'custom'
      ? 'Dịch Vụ Cày Thuê Tùy Chỉnh'
      : slugKey === 'keo-rank'
        ? 'Kéo Rank (Chơi Cùng)'
        : slugKey === 'slot-cam-acc'
          ? 'Slot Cầm Acc'
          : slugKey === 'slot-cung'
            ? 'Slot Cứng (Chơi Cùng)'
            : slugKey === 'top-tuong'
              ? 'Cày Top Tướng'
              : slugKey === 'battle-pass'
                ? 'Cày Battle Pass & Hợp Đồng Đặc Vụ'
                : serviceName || slugKey.replace(/-/g, ' ');

  const guideCopy: ServiceGuideCopy = SERVICE_GUIDE_MAP[slugKey] || {
    questionTitle: (g: string) =>
      `Dịch vụ ${displayServiceTitle} ${g} hoạt động và tính giá như thế nào?`,
    directAnswer: (g: string) =>
      `Dịch vụ ${displayServiceTitle} ${g} trên LEORANK giúp bạn đặt cày theo số trận, theo giờ hoặc trọn gói trực tiếp với Booster uy tín. Tiền thanh toán được bảo vệ qua ký quỹ Escrow 100% đến khi hoàn thành đúng cam kết.`,
    steps: [
      {
        title: '1. Chọn Gói & Số Lượng Mong Muốn',
        desc: () =>
          'Chọn số trận, số giờ hoặc yêu cầu cụ thể (tướng, máy chủ, khung giờ chơi) và xem ngay tổng chi phí minh bạch.',
      },
      {
        title: '2. Nhập Thông Tin Ingame Phù Hợp',
        desc: () =>
          'Với các gói chơi cùng (Kéo rank / Slot cứng), bạn chỉ cần nhập Ingame và Discord (tùy chọn) mà không cần chia sẻ mật khẩu.',
      },
      {
        title: '3. Bảo Vệ Thanh Toán Escrow 100%',
        desc: () =>
          'Hệ thống tạm giữ tiền cọc an toàn và chỉ giải ngân cho Booster sau khi bạn xác nhận hoàn tất đơn hàng.',
      },
    ],
    faqs: (g: string) => [
      {
        q: `Tôi có cần cung cấp mật khẩu khi đặt ${displayServiceTitle} ${g} không?`,
        a: 'Nếu bạn chọn gói Chơi cùng Booster (như Kéo rank hoặc Slot cứng), bạn không cần cung cấp mật khẩu tài khoản — chỉ cần điền tên Ingame để Booster mời vào trận.',
      },
      {
        q: 'Nếu phát sinh sự cố hoặc hủy đơn giữa chừng thì xử lý ra sao?',
        a: 'Bạn có thể gửi yêu cầu hỗ trợ hoặc khiếu nại trực tiếp trong trang chi tiết đơn hàng; bộ phận Admin sẽ đối soát tiến độ thực tế và hoàn phần tiền chưa thực hiện qua Escrow.',
      },
    ],
  };

  const faqs: FaqItem[] = [
    ...guideCopy.faqs(gameName, isAov),
    {
      q: 'Tiền thanh toán có được bảo vệ nếu đơn hàng gặp sự cố không?',
      a: 'Có. Toàn bộ tiền đơn hàng được giữ an toàn trong ví ký quỹ Escrow của LeoRank. Booster chỉ nhận được tiền công sau khi hoàn thành đúng mục tiêu và hết thời hạn đối soát.',
    },
    {
      q: 'Tôi có thể tự chọn Booster hoặc hoàn tiền nếu muốn hủy đơn không?',
      a: 'Bạn có thể tự chọn Booster từ danh sách hoặc để hệ thống ghép Booster phù hợp. Nếu Booster chưa nhận hoặc chưa bắt đầu cày, bạn có thể hủy đơn và nhận hoàn tiền minh bạch về ví.',
    },
  ];

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  const breadcrumbJsonLd = serviceSlug
    ? {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: baseUrl },
          { '@type': 'ListItem', position: 2, name: 'Sàn Dịch Vụ', item: `${baseUrl}/services` },
          { '@type': 'ListItem', position: 3, name: gameName, item: `${baseUrl}/services/${gameId}` },
          {
            '@type': 'ListItem',
            position: 4,
            name: serviceName || serviceSlug,
            item: `${baseUrl}/services/${gameId}/${serviceSlug}`,
          },
        ],
      }
    : null;

  return (
    <section className="mt-6 sm:mt-8 space-y-5 border-t border-zinc-800/80 pt-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      {breadcrumbJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
        />
      )}

      {/* Hướng dẫn nhanh & Trả lời trực tiếp cho AI Search (GEO) */}
      <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-4 sm:p-6 space-y-3.5">
        <div className="flex items-center gap-2 text-white font-bold text-sm sm:text-base">
          <BookOpen className="w-4 h-4 text-cyan-400 shrink-0" />
          <h2>{guideCopy.questionTitle(gameName)}</h2>
        </div>
        <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
          {guideCopy.directAnswer(gameName)}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-zinc-300 leading-relaxed pt-1">
          {guideCopy.steps.map((step, i) => (
            <div key={step.title} className="bg-zinc-950/70 border border-zinc-800/70 rounded-xl p-3.5">
              <div className="font-bold text-white mb-1 flex items-center gap-1.5">
                {i === 2 && <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                <span>{step.title}</span>
              </div>
              <p className="text-zinc-400">
                {step.desc(gameName)}
                {i === 2 && (
                  <>
                    {' '}
                    Xem thêm{' '}
                    <Link href="/terms" className="text-cyan-400 hover:underline">
                      Điều khoản dịch vụ
                    </Link>
                    .
                  </>
                )}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Câu hỏi thường gặp (FAQ) */}
      <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-4 sm:p-6 space-y-3">
        <div className="flex items-center gap-2 text-white font-bold text-sm sm:text-base">
          <HelpCircle className="w-4 h-4 text-amber-400 shrink-0" />
          <h2>Câu hỏi thường gặp về {displayServiceTitle} {gameName}?</h2>
        </div>
        <div className="divide-y divide-zinc-800/80">
          {faqs.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q} className="py-3 first:pt-1 last:pb-1">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-3 text-left text-xs sm:text-sm font-bold text-zinc-200 hover:text-white cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-2 text-xs text-zinc-400 leading-relaxed pr-6">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
