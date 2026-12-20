import Link from 'next/link';
import { ShieldCheck, Layers, Server, ArrowUpRight, Sparkles, CheckCircle2 } from 'lucide-react';
import { GAMES_CATALOG, getGameById } from '@/lib/games';

interface ServiceSeoContentProps {
  gameId: string;
}

const GAME_SPECIFIC_HIGHLIGHTS: Record<
  string,
  { intro: string; bullets: string[] }
> = {
  aov: {
    intro:
      'Với Liên Quân Mobile (AOV), hệ thống hỗ trợ tính giá theo từng bậc rank (Đồng III đến Chiến Tướng / Huyền Thoại) hoặc theo từng Sao lẻ ở mốc Cao Thủ+, hỗ trợ đăng nhập qua Garena, Facebook, Apple ID và Google.',
    bullets: [
      'Chọn mốc Rank hiện tại, Rank mong muốn hoặc số Sao cần cày để xem giá niêm yết theo từng chặng.',
      'Hỗ trợ tùy chọn Cày Siêu Tốc, Chơi cùng Booster (Duo), Đặt lịch khung giờ tránh trùng lúc bạn đăng nhập.',
      'Theo dõi lịch sử trận thắng/thua, số sao cộng từng trận và trạng thái đơn hàng trực tiếp trên hệ thống.',
    ],
  },
  lol: {
    intro:
      'Với Liên Minh Huyền Thoại (LMHT), hệ thống hỗ trợ kiểm tra Riot ID trực tiếp để xác nhận bậc Rank hiện tại và mức cộng điểm LP, áp dụng cho cả chế độ Đơn/Đôi và Linh Hoạt.',
    bullets: [
      'Tùy chọn vị trí đi đường (Top, Rừng, Mid, AD, Support), chỉ định tướng ưu tiên hoặc xem livestream quá trình cày.',
      'Tự động đối chiếu lịch sử trận đấu theo Match ID để minh bạch tiến độ từng ván.',
      'Hỗ trợ cày Rank, cày Trận Thắng (Net Wins), 5 trận Phân Hạng, Thông Thạo Tướng và Coaching 1-1.',
    ],
  },
  valorant: {
    intro:
      'Với Valorant, hệ thống đọc dữ liệu Riot ID & Tracker.gg để xác định đúng Rank hiện tại (Iron đến Radiant) và mức điểm RR cộng mỗi trận, giúp báo giá chính xác theo từng chặng.',
    bullets: [
      'Hỗ trợ tùy chọn Đặc vụ (Agent) chỉ định, Duo cùng Booster không cần giao mật khẩu hoặc Đặt lịch giờ chơi.',
      'Hiển thị chi tiết K/D/A, bản đồ, điểm số và biến động RR của từng trận đấu ngay trong trang chi tiết đơn.',
      'Hỗ trợ cày Rank Boost, Net Wins, Phân Hạng đầu mùa và Coaching 1-1.',
    ],
  },
  tft: {
    intro:
      'Với Đấu Trường Chân Lý (ĐTCL / TFT), bạn có thể đặt cày Rank Boost theo bậc hoặc theo trận thắng với đội ngũ Booster am hiểu meta từng mùa.',
    bullets: [
      'Tính giá minh bạch theo từng chặng từ Sắt đến Thách Đấu trước khi thanh toán.',
      'Có thể đặt khung giờ chơi ưu tiên và trao đổi trực tiếp với Booster trong phòng chat đơn hàng.',
      'Thanh toán qua ví ký quỹ Escrow, chỉ giải ngân khi hoàn thành đúng mục tiêu.',
    ],
  },
};

/**
 * Khối nội dung SEO render phía Server (SSR) giúp Googlebot đọc đầy đủ
 * bảng giá tham khảo, hệ thống bậc Rank, máy chủ và internal links của từng tựa game
 * ngay trong HTML đầu tiên, không phụ thuộc client fetch.
 */
export default function ServiceSeoContent({ gameId }: ServiceSeoContentProps) {
  const game = getGameById(gameId);
  if (!game) return null;

  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.leorankgg.vn').replace(/\/+$/, '');
  const activeServices = (game.defaultServices || []).filter((s) => Boolean(s.slug));
  const otherGames = GAMES_CATALOG.filter((g) => g.active !== false && g.id !== game.id).slice(0, 5);
  const firstRank = game.standardRanks?.[0];
  const lastRank = game.standardRanks?.[game.standardRanks.length - 1];
  const gameHighlight = GAME_SPECIFIC_HIGHLIGHTS[game.id.toLowerCase()];

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Trang chủ',
        item: baseUrl,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Sàn Dịch Vụ',
        item: `${baseUrl}/services`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: game.name,
        item: `${baseUrl}/services/${game.id}`,
      },
    ],
  };

  return (
    <section
      aria-label={`Thông tin và bảng giá dịch vụ cày thuê ${game.name}`}
      className="bg-zinc-950 border-t border-zinc-900 pt-6 sm:pt-8 pb-[calc(6.5rem+env(safe-area-inset-bottom))] xl:pb-12 px-3 sm:px-6 text-zinc-300"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <div className="max-w-6xl mx-auto space-y-8">
        {/* 1. Tổng quan dịch vụ cày thuê theo tựa game */}
        <div className="rounded-2xl bg-zinc-900/50 border border-zinc-800/80 p-5 sm:p-7 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Tổng quan dịch vụ {game.shortName}</span>
          </div>

          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            Dịch vụ Cày Thuê {game.name} ({game.shortName}) tại LEORANK
          </h2>

          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
            LEORANK cung cấp giải pháp kết nối khách hàng với đội ngũ Booster cho tựa game{' '}
            <strong className="text-zinc-200">{game.name}</strong>
            {firstRank && lastRank ? ` từ bậc ${firstRank} đến ${lastRank}` : ''}. Bảng giá cày thuê{' '}
            {game.shortName} được niêm yết công khai theo từng chặng rank, từng điểm số hoặc từng trận thắng giúp bạn
            chủ động kiểm tra chi phí và theo dõi tiến độ theo thời gian thực.
          </p>

          {gameHighlight && (
            <div className="rounded-xl bg-zinc-950/60 border border-zinc-800/80 p-4 space-y-2">
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                {gameHighlight.intro}
              </p>
              <ul className="list-disc pl-5 space-y-1 text-xs text-zinc-400">
                {gameHighlight.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-zinc-950/70 border border-zinc-800/70">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <div className="font-bold text-white">Bảo mật tài khoản AES-256</div>
                <span className="text-zinc-400">Hỗ trợ chế độ Cày Duo không cần mật khẩu và đặt lịch cấm chơi.</span>
              </div>
            </div>
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-zinc-950/70 border border-zinc-800/70">
              <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <div className="font-bold text-white">Tạm giữ thanh toán an toàn</div>
                <span className="text-zinc-400">Tiền công chỉ giải ngân cho Booster sau khi hoàn thành và đối soát.</span>
              </div>
            </div>
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-zinc-950/70 border border-zinc-800/70">
              <Layers className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <div className="font-bold text-white">100% cày tay thuần kỹ năng</div>
                <span className="text-zinc-400">Nghiêm cấm tool/hack, hỗ trợ kiểm tra lịch sử trận đấu minh bạch.</span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Danh sách các dịch vụ & bảng giá tham khảo (Internal Links) */}
        {activeServices.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg sm:text-xl font-bold text-white">
              Bảng Giá Tham Khảo &amp; Các Gói Dịch Vụ {game.shortName}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {activeServices.map((svc) => (
                <Link
                  key={svc.slug}
                  href={`/services/${game.id}/${svc.slug}`}
                  className="group p-4 rounded-2xl bg-zinc-900/40 hover:bg-zinc-900/80 border border-zinc-800/80 hover:border-cyan-500/40 transition-all flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-white group-hover:text-cyan-300 transition-colors">
                        {svc.name}
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-zinc-500 group-hover:text-cyan-400 shrink-0" />
                    </div>
                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">{svc.desc}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-zinc-800/60 text-xs">
                    <span className="text-zinc-500">Giá tham khảo</span>
                    <span className="font-mono font-bold text-emerald-400">
                      {svc.defaultPrice > 0
                        ? `Từ ${svc.defaultPrice.toLocaleString('vi-VN')} đ${svc.unitName ? ` / ${svc.unitName}` : ''}`
                        : 'Tính theo bậc Rank'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* 3. Bậc Rank & Máy chủ hỗ trợ */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {game.standardRanks && game.standardRanks.length > 0 && (
            <div className="p-5 rounded-2xl bg-zinc-900/40 border border-zinc-800/80 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Hệ thống bậc Rank {game.shortName} hỗ trợ</span>
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {game.standardRanks.join(' • ')}
              </p>
            </div>
          )}

          {game.standardServers && game.standardServers.length > 0 && (
            <div className="p-5 rounded-2xl bg-zinc-900/40 border border-zinc-800/80 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Server className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Máy chủ &amp; Khu vực phục vụ</span>
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                {game.standardServers.map((sv) => sv.name).join(' • ')}
              </p>
            </div>
          )}
        </div>

        {/* 4. Liên kết nhanh các tựa game khác */}
        {otherGames.length > 0 && (
          <div className="pt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <span className="font-semibold text-zinc-300 mr-1">Dịch vụ cày thuê game khác:</span>
            {otherGames.map((g) => (
              <Link
                key={g.id}
                href={`/services/${g.id}/rank-boost`}
                className="px-3 py-1.5 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-cyan-300 transition-colors"
              >
                Cày thuê {g.shortName}
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
