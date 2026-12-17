import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import { ShieldCheck, Lock, Key, EyeOff, Database, Server, RefreshCw, ArrowRight } from 'lucide-react';
import BackButton from '@/components/BackButton';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Chính Sách Bảo Mật | LEORANK',
  description: 'Chính sách bảo vệ dữ liệu cá nhân, cam kết mã hóa mật khẩu AES-256, quy trình 04 bước xóa/hạn chế xử lý dữ liệu và an toàn thông tin người dùng tại LEORANK.',
  alternates: { canonical: '/privacy' },
  openGraph: {
    title: 'Chính Sách Bảo Mật | LEORANK',
    description: 'Chính sách bảo vệ dữ liệu cá nhân, cam kết mã hóa mật khẩu AES-256 và an toàn thông tin người dùng tại LEORANK.',
    url: '/privacy',
  },
};

export default function PrivacyPage() {
  const currentDate = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());

  const SECTIONS = [
    {
      id: 'ma-hoa-mat-khau',
      title: '1. Tiêu Chuẩn Mã Hóa Mật Khẩu Game (AES-256 Protocol)',
      icon: Lock,
      color: 'text-cyan-400',
      bg: 'bg-cyan-500/10 border-cyan-500/20',
      content: (
        <>
          <p className="leading-relaxed">
            LEORANK nhận thức sâu sắc rằng thông tin đăng nhập tài khoản game của bạn (LMHT, Valorant, Tốc Chiến, ĐTCL...) là tài sản vô giá. Vì vậy, toàn bộ mật khẩu tài khoản game do Khách hàng cung cấp đều được mã hóa bằng thuật toán cấp quân sự <strong>AES-256-GCM</strong> kết hợp với khóa bí mật Master Key xoay vòng trên server độc lập.
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-3 text-zinc-300">
            <li>Mật khẩu dạng văn bản thuần (plaintext) <strong>không bao giờ</strong> được lưu trữ vào Cơ sở dữ liệu.</li>
            <li>Thông tin giải mã chỉ được cấp quyền truy cập duy nhất cho Booster đã nhận đơn hàng và tự động thu hồi/khóa quyền ngay sau khi đơn hàng hoàn tất hoặc bị hủy.</li>
            <li>Chúng tôi khuyến khích khách hàng cài đặt mã xác thực 2 bước (2FA) hoặc đổi mật khẩu sau khi hoàn thành đơn cày thuê.</li>
          </ul>
        </>
      ),
    },
    {
      id: 'thong-tin-thu-thap',
      title: '2. Các Loại Thông Tin Chúng Tôi Thu Thập',
      icon: Database,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10 border-emerald-500/20',
      content: (
        <>
          <p className="leading-relaxed">
            Chúng tôi tuân thủ nghiêm ngặt nguyên tắc tối giản hóa dữ liệu (Data Minimization) và chỉ thu thập các dữ liệu thực sự cần thiết để vận hành sàn:
          </p>
          <ul className="list-disc pl-5 space-y-2.5 mt-3 text-zinc-300">
            <li><strong>Thông tin tài khoản:</strong> Tên người dùng (username), địa chỉ Email và Mật khẩu đăng nhập hệ thống (được băm bằng Bcrypt Salt 10 vòng bảo mật).</li>
            <li><strong>Thông tin đơn hàng game:</strong> Tên ingame, ID thi đấu, bậc Rank hiện tại, Rank mục tiêu và thông tin đăng nhập game phục vụ đơn hàng.</li>
            <li><strong>Dữ liệu giao dịch ngân hàng:</strong> Mã tham chiếu giao dịch VietQR/SePay, số tiền và thời gian đối soát. LEORANK <strong>không bao giờ</strong> lưu trữ mật khẩu ngân hàng, mã OTP hay số thẻ tín dụng của bạn.</li>
            <li><strong>Nhật ký kỹ thuật & bảo mật:</strong> Địa chỉ IP, loại trình duyệt và Cookie phiên nhằm mục đích phát hiện tấn công DDoS, bảo vệ tài khoản khỏi xâm nhập trái phép.</li>
          </ul>
        </>
      ),
    },
    {
      id: 'muc-dich-su-dung',
      title: '3. Mục Đích Sử Dụng Thông Tin & Cam Kết Không Bán Dữ Liệu',
      icon: EyeOff,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10 border-amber-500/20',
      content: (
        <>
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm mb-4">
            <strong>Cam kết danh dự:</strong> LEORANK tuyệt đối không bán, không cho thuê, không chia sẻ dữ liệu cá nhân của người dùng cho bất kỳ bên thứ ba hay mạng lưới quảng cáo nào vì mục đích thương mại.
          </div>
          <p className="leading-relaxed">
            Thông tin của bạn được sử dụng duy nhất cho các mục đích:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 mt-2 text-zinc-300">
            <li>Khởi tạo, khớp lệnh và quản lý tiến độ thực hiện đơn hàng cày thuê.</li>
            <li>Thực hiện đối soát giao dịch nạp / rút tiền và bảo chứng ký quỹ Escrow.</li>
            <li>Gửi thông báo cập nhật trạng thái đơn qua Email hoặc hệ thống thông báo realtime.</li>
            <li>Xử lý khiếu nại, tranh chấp giữa Khách hàng và Booster.</li>
          </ul>
        </>
      ),
    },
    {
      id: 'quyen-nguoi-dung',
      title: '4. Quy Trình 04 Bước Hạn Chế Xử Lý, Xóa & Hủy Dữ Liệu Cá Nhân',
      icon: Server,
      color: 'text-purple-400',
      bg: 'bg-purple-500/10 border-purple-500/20',
      content: (
        <>
          <p className="leading-relaxed">
            Bạn có toàn quyền kiểm soát, chỉnh sửa, yêu cầu hạn chế xử lý hoặc xóa/hủy dữ liệu cá nhân tại LEORANK theo quy trình <strong>04 bước</strong> minh bạch:
          </p>
          <ol className="list-decimal pl-5 space-y-2 mt-3 text-zinc-300">
            <li><strong>Bước 1 — Gửi yêu cầu:</strong> Gửi yêu cầu qua trang <Link href="/contact" className="text-emerald-400 hover:underline font-semibold">Liên hệ</Link> hoặc email <code className="text-cyan-400 bg-zinc-950 px-1.5 py-0.5 rounded">support@leorankgg.vn</code> nêu rõ tài khoản và phạm vi dữ liệu cần hạn chế xử lý hoặc xóa.</li>
            <li><strong>Bước 2 — Tiếp nhận & xác minh (trong 24 giờ):</strong> Bộ phận vận hành xác thực quyền sở hữu tài khoản để tránh giả mạo hoặc xóa nhầm dữ liệu.</li>
            <li><strong>Bước 3 — Kiểm tra nghĩa vụ đang mở & hạn chế xử lý:</strong> Hệ thống tạm ngừng xử lý dữ liệu tiếp thị/hồ sơ công khai và kiểm tra xem tài khoản còn đơn hàng đang chạy hoặc khiếu nại chờ đối soát hay không.</li>
            <li><strong>Bước 4 — Xóa / hủy dữ liệu & phản hồi (tối đa 72 giờ làm việc):</strong> Xóa hoặc ẩn danh toàn bộ thông tin tài khoản game và hồ sơ cá nhân liên quan, trừ nhật ký giao dịch bắt buộc lưu giữ để đối soát kế toán hoặc giải quyết tranh chấp theo quy định pháp luật.</li>
          </ol>
          <p className="text-xs text-zinc-400 mt-3 leading-relaxed">
            Ngoài ra, ngay khi đơn hàng hoàn thành hoặc bị hủy, quyền truy cập thông tin tài khoản game phía Booster sẽ tự động bị khóa trên hệ thống.
          </p>
        </>
      ),
    },
    {
      id: 'chinh-sach-cookie',
      title: '5. Chính Sách Cookie & Lưu Trữ Cục Bộ (Local Storage)',
      icon: Key,
      color: 'text-pink-400',
      bg: 'bg-pink-500/10 border-pink-500/20',
      content: (
        <div className="space-y-4">
          <p className="leading-relaxed">
            Chúng tôi chỉ sử dụng các tệp <strong>Cookie kỹ thuật</strong> và <strong>Local Storage</strong> thiết yếu nhằm duy trì phiên đăng nhập an toàn và tối ưu trải nghiệm sử dụng:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-zinc-950/70 border border-zinc-800/90 space-y-1.5">
              <div className="text-xs font-extrabold text-cyan-300 uppercase tracking-wider">
                Cookie Phiên (HttpOnly JWT)
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Giữ trạng thái đăng nhập bảo mật, chống giả mạo phiên truy cập (CSRF/XSS) và bảo vệ giao dịch nạp/rút.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-zinc-950/70 border border-zinc-800/90 space-y-1.5">
              <div className="text-xs font-extrabold text-pink-300 uppercase tracking-wider">
                Local Storage Tùy Chọn
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Ghi nhớ ngôn ngữ hiển thị, giao diện Dark Mode và trạng thái thông báo để bạn không phải thiết lập lại.
              </p>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
            Bạn có thể xóa Cookie bất kỳ lúc nào trong cài đặt trình duyệt mà <strong>không ảnh hưởng</strong> tới số dư ví hay lịch sử đơn hàng của tài khoản.
          </p>
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-sans selection:bg-emerald-500/30 pb-24 relative overflow-hidden">
      <Navbar />

      {/* Background Lighting */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-emerald-600/10 blur-[140px] rounded-full pointer-events-none" />

      <div className="max-w-4xl mx-auto px-6 pt-32 relative z-10">
        <div className="mb-8">
          <BackButton />
        </div>

        {/* Header */}
        <div className="mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-6">
            <ShieldCheck className="w-4 h-4" /> Cam Kết Bảo Mật 100% • AES-256 Active
          </div>
          <h1 className="text-3xl md:text-5xl font-black mb-4 tracking-tight">Chính Sách Bảo Mật Dữ Liệu</h1>
          <p className="text-zinc-400 text-base md:text-lg leading-relaxed">
            LEORANK cam kết bảo vệ dữ liệu cá nhân và tài khoản game của bạn bằng các tiêu chuẩn an ninh mạng cao nhất hiện nay.
          </p>
        </div>

        {/* Highlight Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-12">
          <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 shadow-sm flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Mã Hóa AES-256</div>
              <div className="text-[11px] text-zinc-500">Mật khẩu game an toàn</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 shadow-sm flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
              <EyeOff className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Không Bán Dữ Liệu</div>
              <div className="text-[11px] text-zinc-500">Bảo mật thông tin 100%</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 shadow-sm flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 shrink-0">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Thu Hồi Quyền Tức Thì</div>
              <div className="text-[11px] text-zinc-500">Ngay khi xong đơn</div>
            </div>
          </div>
        </div>

        {/* Sections */}
        <div className="space-y-6">
          {SECTIONS.map((sec) => (
            <section
              key={sec.id}
              id={sec.id}
              className="bg-zinc-900/70 p-6 md:p-8 rounded-2xl border border-zinc-800/80 shadow-sm hover:border-zinc-700 transition-all"
            >
              <h2 className="text-lg md:text-xl font-bold text-white mb-4 flex items-center gap-3">
                <span className={`p-1.5 rounded-lg border ${sec.bg} ${sec.color}`}>
                  <sec.icon className="w-4 h-4" />
                </span>
                <span>{sec.title}</span>
              </h2>
              <div className="text-sm md:text-base text-zinc-300 leading-relaxed space-y-3">
                {sec.content}
              </div>
            </section>
          ))}
        </div>

        {/* Footer Callout */}
        <div className="mt-12 p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800 text-center text-xs text-zinc-400 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span>Bạn cần tư vấn về chính sách bảo mật hoặc muốn yêu cầu xóa dữ liệu cá nhân?</span>
          <Link
            href="/contact"
            className="text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 shrink-0"
          >
            <span>Liên hệ bộ phận DPO</span>
            <ArrowRight size={13} />
          </Link>
        </div>

      </div>
    </div>
  );
}
