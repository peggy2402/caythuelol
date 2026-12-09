'use client';

import { useState, useMemo } from 'react';
import Navbar from '@/components/Navbar';
import Banner from '@/components/home/Banner';
import { Search, ChevronDown, BookOpen, Shield, CreditCard, Gamepad2, Award, Headphones, ArrowRight, MessageSquare, Zap } from 'lucide-react';
import BackButton from '@/components/BackButton';
import Link from 'next/link';
import { FaDiscord, FaFacebook } from 'react-icons/fa';
import ZaloIcon from '@/components/icons/ZaloIcon';

const FAQ_CATEGORIES = [
  {
    id: 'security',
    title: 'Tài Khoản & Ký Quỹ Escrow',
    icon: Shield,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10 border-emerald-500/20',
    items: [
      {
        q: 'Tài khoản game của tôi có an toàn tuyệt đối khi giao cho Booster không?',
        a: 'Hoàn toàn an toàn. Mật khẩu game của bạn được mã hóa một chiều bằng chuẩn AES-256 trên server và chỉ được giải mã cấp phép duy nhất cho Booster nhận đơn. Hệ thống tuyệt đối cấm Booster đổi mật khẩu, không tiêu xài tài nguyên ingame (Tinh Hoa Lam, RP, Radianite, Điểm...). Mọi Booster đều phải ký hợp đồng điện tử và ký quỹ bảo chứng trước khi nhận việc.'
      },
      {
        q: 'Cơ chế giữ tiền thông minh (Escrow) hoạt động như thế nào?',
        a: 'Khi bạn thanh toán đơn hàng, tiền được giữ tạm khóa trong ví Escrow an toàn của LEORANK. Booster sẽ ứng trước trách nhiệm cày đủ mục tiêu. Chỉ sau khi Booster nộp bằng chứng hoàn thành (ảnh chụp màn hình, lịch sử trận đấu) và bạn kiểm tra xác nhận hài lòng, tiền công mới được hệ thống giải ngân cho Booster.'
      },
      {
        q: 'Tôi có thể chơi game khi Booster đang cày không?',
        a: 'Bạn có thể chọn tính năng "Đặt lịch cấm chơi" ngay khi tạo đơn để quy định khung giờ bạn muốn tự vào game chơi cùng bạn bè. Ngoài khung giờ đó, bạn không nên đăng nhập đè khi Booster đang trong trận để tránh bị xử thua hoặc ngắt quãng chuỗi thắng.'
      }
    ]
  },
  {
    id: 'orders',
    title: 'Đặt Đơn & Dịch Vụ Cày Thuê',
    icon: Gamepad2,
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10 border-cyan-500/20',
    items: [
      {
        q: 'Cày Net Wins (Rank Cao Thủ / Thách Đấu / Thần Thoại) tính điểm thế nào?',
        a: 'Net Wins được định nghĩa = (Số trận Thắng - Số trận Thua). Ví dụ bạn đặt gói 5 Net Wins, nếu Booster đánh 7 trận thắng và 2 trận thua (7 - 2 = 5) là hoàn thành đơn. Đối với gói cày theo Điểm LP, hệ thống sẽ đối soát trực tiếp theo số LP hiện tại và LP mục tiêu.'
      },
      {
        q: 'Chế độ Cày Duo cùng Booster là gì?',
        a: 'Chế độ Duo cho phép bạn trực tiếp đăng nhập tài khoản của mình và vào phòng tổ đội đánh chung với Booster trình độ Thách Đấu / Radiant. Bạn không cần phải đưa mật khẩu cho bất kỳ ai, vừa được kéo rank vừa được nghe call và học hỏi mẹo thi đấu.'
      },
      {
        q: 'Booster có sử dụng Tool, Hack hoặc Phần mềm thứ 3 không?',
        a: 'Tuyệt đối KHÔNG. LEORANK áp dụng quy tắc Zero Tolerance (Không khoan nhượng): Bất kỳ Booster nào sử dụng can thiệp phần mềm sẽ bị khóa tài khoản vĩnh viễn, tịch thu toàn bộ số tiền cọc bảo chứng và sàn cam kết đền bù 100% thiệt hại tài khoản cho khách hàng.'
      }
    ]
  },
  {
    id: 'payment',
    title: 'Thanh Toán, Hoàn Tiền & Khiếu Nại',
    icon: CreditCard,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10 border-amber-500/20',
    items: [
      {
        q: 'Tôi có được hoàn tiền nếu Booster không hoàn thành mục tiêu không?',
        a: 'Chắc chắn có. Nếu Booster tự ý hủy đơn, trễ hạn cam kết hoặc không đạt mục tiêu rank bạn yêu cầu, tiền cọc Escrow sẽ được hoàn trả đầy đủ về ví LEORANK của bạn ngay tức thì. Bạn có thể dùng tiền đó để giao lại cho Booster khác hoặc rút về tài khoản ngân hàng.'
      },
      {
        q: 'Nếu xảy ra tranh chấp giữa Khách hàng và Booster thì giải quyết thế nào?',
        a: 'Bạn chỉ cần bấm nút "Khiếu nại đơn hàng" tại trang chi tiết đơn. Đội ngũ Trọng tài Admin LEORANK sẽ lập tức can thiệp, khóa tiến trình giải ngân, trích xuất log chat, lịch sử trận đấu và đưa ra phán quyết công bằng trong vòng tối đa 2 đến 6 giờ làm việc.'
      },
      {
        q: 'Nạp tiền vào ví LEORANK mất bao lâu?',
        a: 'Hệ thống tích hợp cổng thanh toán VietQR tự động khớp lệnh qua SePay. Tiền sẽ vào ví của bạn trong vòng 3 đến 10 giây ngay sau khi ngân hàng báo chuyển khoản thành công với đúng cú pháp mã nạp.'
      }
    ]
  },
  {
    id: 'booster',
    title: 'Trở Thành Booster & Thu Nhập',
    icon: Award,
    color: 'text-purple-400',
    bg: 'bg-purple-500/10 border-purple-500/20',
    items: [
      {
        q: 'Điều kiện để trở thành Booster chính thức tại LEORANK là gì?',
        a: 'Bạn cần đạt mức Rank tối thiểu từ Cao Thủ trở lên (đối với LMHT, Tốc Chiến, ĐTCL) hoặc Immortal trở lên (đối với Valorant), vượt qua bài phỏng vấn test kỹ năng, ký hợp đồng điện tử cam kết tuân thủ quy chế và thanh toán phí kích hoạt quyền đối tác.'
      },
      {
        q: 'Booster nhận tỷ lệ chia sẻ doanh thu bao nhiêu và rút tiền như thế nào?',
        a: 'Booster tại LEORANK nhận mức chiết khấu cực cao lên đến 85% giá trị đơn hàng. Tiền công hoàn thành được cộng vào ví ngay khi khách nghiệm thu và có thể thực hiện lệnh rút tiền về bất kỳ tài khoản ngân hàng Việt Nam nào 24/7.'
      }
    ]
  }
];

export default function HelpCenterPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [openIndex, setOpenIndex] = useState<string>('security-0');

  // Lọc FAQs theo từ khóa tìm kiếm và danh mục
  const filteredFaqs = useMemo(() => {
    return FAQ_CATEGORIES.map(cat => {
      if (selectedCat !== 'all' && cat.id !== selectedCat) return null;

      const matchedItems = cat.items.filter(item => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
      });

      if (matchedItems.length === 0) return null;

      return {
        ...cat,
        items: matchedItems
      };
    }).filter(Boolean);
  }, [searchQuery, selectedCat]);

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-sans selection:bg-blue-500/30 pb-20 relative overflow-hidden">
      <Navbar />

      {/* Background Lighting */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-cyan-600/10 blur-[140px] rounded-full pointer-events-none" />

      <div className="max-w-4xl mx-auto px-6 pt-32 relative z-10">
        <Banner className="mb-6 sm:mb-8" />

        <div className="mb-8 flex justify-start w-full">
          <BackButton />
        </div>

        {/* Hero Search */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-bold uppercase tracking-wider mb-6">
            <BookOpen className="w-4 h-4" /> LEORANK Help Center & Knowledge Base
          </div>
          <h1 className="text-3xl md:text-5xl font-black mb-4 tracking-tight">Trung Tâm Trợ Giúp & Hướng Dẫn</h1>
          <p className="text-zinc-400 text-sm md:text-base max-w-xl mx-auto mb-8">
            Tìm kiếm câu trả lời nhanh chóng cho các thắc mắc về cơ chế Escrow, bảo mật tài khoản game và quy trình giao nhận đơn.
          </p>

          <div className="relative max-w-xl mx-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 w-5 h-5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Nhập từ khóa tìm kiếm (Ví dụ: Escrow, Net Wins, hoàn tiền, tool...)"
              className="w-full bg-zinc-900/90 border border-zinc-800 rounded-2xl pl-12 pr-4 py-4 focus:border-cyan-500 text-white text-sm outline-none backdrop-blur-sm transition-all shadow-xl placeholder:text-zinc-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-zinc-500 hover:text-white"
              >
                Xóa
              </button>
            )}
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
          <button
            type="button"
            onClick={() => setSelectedCat('all')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedCat === 'all'
                ? 'bg-cyan-500 text-black shadow-lg shadow-cyan-500/20'
                : 'bg-zinc-900/80 text-zinc-400 hover:text-white border border-zinc-800 hover:border-zinc-700'
            }`}
          >
            Tất cả chủ đề
          </button>
          {FAQ_CATEGORIES.map(cat => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCat(cat.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                selectedCat === cat.id
                  ? 'bg-cyan-500 text-black shadow-lg shadow-cyan-500/20'
                  : 'bg-zinc-900/80 text-zinc-400 hover:text-white border border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <cat.icon className="w-3.5 h-3.5" />
              <span>{cat.title}</span>
            </button>
          ))}
        </div>

        {/* FAQs Accordion */}
        <div className="space-y-10">
          {filteredFaqs.length > 0 ? (
            filteredFaqs.map((cat: any) => (
              <div key={cat.id} className="space-y-4">
                <h2 className="text-lg font-bold flex items-center gap-2.5 text-zinc-200 border-b border-zinc-800/80 pb-3">
                  <span className={`p-1.5 rounded-lg border ${cat.bg} ${cat.color}`}>
                    <cat.icon className="w-4 h-4" />
                  </span>
                  <span>{cat.title}</span>
                </h2>

                <div className="space-y-3">
                  {cat.items.map((item: any, iIdx: number) => {
                    const id = `${cat.id}-${iIdx}`;
                    const isOpen = openIndex === id;
                    return (
                      <div
                        key={id}
                        className={`border rounded-2xl overflow-hidden transition-all duration-300 ${
                          isOpen
                            ? 'bg-zinc-900/90 border-cyan-500/40 shadow-lg shadow-cyan-500/5'
                            : 'bg-zinc-950/60 border-zinc-800/80 hover:border-zinc-700'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setOpenIndex(isOpen ? '' : id)}
                          className="w-full flex items-center justify-between p-5 text-left font-bold text-sm text-zinc-100 hover:text-cyan-300 transition-colors cursor-pointer gap-4"
                        >
                          <span>{item.q}</span>
                          <ChevronDown className={`w-5 h-5 text-zinc-500 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180 text-cyan-400' : ''}`} />
                        </button>
                        {isOpen && (
                          <div className="px-5 pb-5 text-zinc-400 text-sm leading-relaxed border-t border-zinc-800/40 pt-3">
                            {item.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12 bg-zinc-900/40 border border-zinc-800 rounded-2xl">
              <Search className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
              <div className="text-base font-bold text-zinc-300 mb-1">Không tìm thấy câu hỏi phù hợp</div>
              <p className="text-xs text-zinc-500">Thử gõ từ khóa khác hoặc liên hệ trực tiếp với bộ phận chăm sóc khách hàng bên dưới.</p>
            </div>
          )}
        </div>

        {/* 24/7 Quick Contact Callout */}
        <div className="mt-16 p-8 bg-gradient-to-r from-cyan-950/40 via-zinc-900/90 to-blue-950/40 border border-cyan-500/30 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl">
          <div className="space-y-1 text-center md:text-left">
            <h3 className="text-xl font-black text-white flex items-center justify-center md:justify-start gap-2">
              <Headphones className="w-5 h-5 text-cyan-400" /> Vẫn cần hỗ trợ thêm?
            </h3>
            <p className="text-xs text-zinc-400">
              Đội ngũ trực ban LEORANK luôn sẵn sàng giải đáp thắc mắc và xử lý khiếu nại 24/7.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href="https://zalo.me/g/x35g9iq7smccr5kowqw4"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-[#0068FF] hover:bg-[#0058DB] text-white text-xs font-bold flex items-center gap-2 transition-all shadow-md group"
            >
              <ZaloIcon size={16} /> <span>Zalo Hỗ Trợ Ba Mẹ</span>
            </a>
            <a
              href="https://facebook.com/leorank.site"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-[#1877F2] hover:bg-[#166fe5] text-white text-xs font-bold flex items-center gap-2 transition-all shadow-md"
            >
              <FaFacebook size={16} /> Facebook Fanpage
            </a>
            <Link
              href="/contact"
              className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold flex items-center gap-2 transition-all border border-zinc-700"
            >
              <span>Gửi Ticket Hỗ Trợ</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
