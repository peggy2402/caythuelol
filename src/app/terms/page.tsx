import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import { FileText, ShieldAlert, Scale, CheckCircle2, AlertTriangle, ArrowRight, ShieldCheck, Lock } from 'lucide-react';
import BackButton from '@/components/BackButton';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Điều Khoản Dịch Vụ & Quy Chế Sàn | LEORANK',
  description: 'Điều khoản và quy chế hoạt động của nền tảng kết nối dịch vụ esports LEORANK. Quy định về vai trò trung gian, tạm giữ thanh toán, quyền và nghĩa vụ của Khách hàng và Booster.',
  alternates: { canonical: '/terms' },
  openGraph: {
    title: 'Điều Khoản Dịch Vụ & Quy Chế Sàn | LEORANK',
    description: 'Điều khoản và quy chế hoạt động của nền tảng kết nối dịch vụ esports LEORANK.',
    url: '/terms',
  },
};

export default function TermsPage() {
  const currentDate = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());

  const SECTIONS = [
    {
      id: 'chap-nhan-dieu-khoan',
      title: '1. Chấp Nhận Điều Khoản & Phạm Vi Áp Dụng',
      content: (
        <>
          <p className="leading-relaxed">
            Chào mừng bạn đến với sàn giao dịch dịch vụ thể thao điện tử <strong>LEORANK</strong> (gọi tắt là "LEORANK", "chúng tôi"). Bằng việc truy cập, đăng ký tài khoản hoặc sử dụng bất kỳ tính năng nào trên nền tảng (bao gồm website <code className="text-cyan-400 bg-zinc-950 px-2 py-0.5 rounded">leorankgg.vn</code> và hệ thống API liên kết), bạn xác nhận đã đọc, hiểu rõ và đồng ý bị ràng buộc vô điều kiện bởi toàn bộ các điều khoản được quy định tại văn bản này.
          </p>
          <p className="mt-3 leading-relaxed">
            Nếu bạn không đồng ý với bất kỳ phần nào trong Điều khoản này, vui lòng ngừng ngay việc truy cập và sử dụng dịch vụ của LEORANK.
          </p>
        </>
      ),
    },
    {
      id: 'co-che-escrow',
      title: '2. Vai Trò Nền Tảng, Cơ Chế Tạm Giữ Thanh Toán & Giải Ngân',
      content: (
        <>
          <p className="leading-relaxed">
            LEORANK là nền tảng công nghệ trung gian kết nối Khách hàng với <strong>Booster (nhà cung cấp dịch vụ độc lập)</strong>. Cơ chế thanh toán và đối soát trên hệ thống vận hành theo 04 bước:
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-3 text-zinc-300">
            <li><strong>Nạp tiền & Ví nội bộ:</strong> Khách hàng nạp tiền vào ví tài khoản thông qua cổng chuyển khoản VietQR / SePay (tự động cộng số dư khi đúng cú pháp) hoặc sử dụng số dư khả dụng để đặt đơn.</li>
            <li><strong>Tạm giữ thanh toán đơn hàng:</strong> Khi Khách hàng đặt đơn, khoản thanh toán (100% hoặc tỷ lệ đặt cọc tùy gói dịch vụ) được khấu trừ khỏi ví Khách hàng và hệ thống ghi nhận trạng thái tạm giữ để đối soát.</li>
            <li><strong>Số dư chờ đối soát của Booster:</strong> Sau khi Booster hoàn tất và cập nhật kết quả, tiền công được ghi vào <strong>số dư chờ (Pending Balance)</strong> trong thời hạn chờ khiếu nại/nghiệm thu (mặc định 24 giờ hoặc theo cấu hình hệ thống, hoặc giải ngân ngay khi Khách hàng bấm xác nhận đánh giá nghiệm thu).</li>
            <li><strong>Số dư khả dụng & Rút tiền:</strong> Hết thời hạn đối soát mà không có tranh chấp, tiền công chuyển sang <strong>số dư khả dụng</strong> để Booster tạo yêu cầu rút về tài khoản ngân hàng (được Admin kiểm tra và duyệt chuyển khoản).</li>
          </ul>
        </>
      ),
    },
    {
      id: 'quy-dinh-khach-hang',
      title: '3. Quyền Lợi & Nghĩa Vụ Của Khách Hàng',
      content: (
        <>
          <p className="leading-relaxed">
            Để đảm bảo đơn hàng được thực hiện suôn sẻ và đạt tỷ lệ thắng cao nhất, Khách hàng cam kết tuân thủ các quy tắc sau:
          </p>
          <ul className="list-disc pl-5 space-y-2.5 mt-3 text-zinc-300">
            <li><strong>Cung cấp thông tin chính xác:</strong> Cung cấp tài khoản, mật khẩu game và server chuẩn xác. Khuyến khích đổi sang mật khẩu tạm trước khi giao dịch.</li>
            <li><strong>Tuyệt đối không đăng nhập đè (Double Login):</strong> Khách hàng không được đăng nhập vào tài khoản game trong lúc Booster đang thực hiện đơn (trừ khung giờ quy định tại tính năng "Đặt lịch cấm chơi"). Mọi trận đấu bị xử thua do đăng nhập đè sẽ được tính vào trách nhiệm của khách hàng.</li>
            <li><strong>Giao dịch qua sàn:</strong> Tuyệt đối không giao dịch ngầm, chuyển tiền riêng cho Booster bên ngoài hệ thống. LEORANK từ chối bảo hộ quyền lợi đối với bất kỳ thỏa thuận riêng nào ngoài nền tảng.</li>
          </ul>
        </>
      ),
    },
    {
      id: 'quy-dinh-booster',
      title: '4. Tiêu Chuẩn Nghề Nghiệp Dành Cho Booster (Zero Tolerance)',
      content: (
        <>
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm mb-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 text-rose-400 mt-0.5" />
            <div>
              <strong>Chính sách Không Khoan Nhượng (Zero Tolerance):</strong> Mọi hành vi gian lận đều bị xử lý ngay lập tức ở mức phạt cao nhất.
            </div>
          </div>
          <ul className="list-disc pl-5 space-y-2 text-zinc-300">
            <li><strong>Nghiêm cấm Tool, Script, Hack:</strong> Tuyệt đối không sử dụng bất kỳ phần mềm can thiệp thứ ba nào. Booster vi phạm sẽ bị khóa tài khoản vĩnh viễn, tịch thu toàn bộ số dư và tiền cọc để bồi thường thiệt hại cho khách hàng.</li>
            <li><strong>Bảo mật tài sản ingame:</strong> Không được tiêu xài Tinh Hoa Lam, RP, Radianite, Điểm kinh nghiệm, Mảnh trang phục của khách hàng khi chưa có sự đồng ý bằng văn bản trong khung chat đơn hàng.</li>
            <li><strong>Ẩn danh & Giữ thái độ chuyên nghiệp:</strong> Không chat toxic, không kết bạn hoặc tiết lộ thân phận của chủ tài khoản khi đang thi đấu.</li>
            <li><strong>Tư cách nhà cung cấp độc lập:</strong> Booster chủ động thiết lập bảng giá, dịch vụ hỗ trợ, chịu trách nhiệm về chất lượng thực hiện đơn hàng và tự thực hiện nghĩa vụ thuế thu nhập cá nhân (nếu có) theo quy định pháp luật.</li>
            <li><strong>Không bỏ đơn giữa chừng:</strong> Nhận đơn có trách nhiệm, đảm bảo hoàn thành đúng thời hạn cam kết.</li>
          </ul>
        </>
      ),
    },
    {
      id: 'chinh-sach-hoan-tien',
      title: '5. Quy Trình Đặt Hàng 04 Bước, Hoàn Tiền & Giải Quyết Khiếu Nại',
      content: (
        <>
          <p className="leading-relaxed">
            <strong>Trình tự rà soát và xác lập đơn hàng:</strong> (1) Chọn tựa game, dịch vụ và Booster hoặc Sàn Việc Làm → (2) Nhập thông tin đơn và kiểm tra bảng kê chi tiết giá, phí nền tảng, ưu đãi → (3) Xác nhận đồng ý điều khoản dịch vụ → (4) Thanh toán và theo dõi tiến độ trực tiếp trên hệ thống.
          </p>
          <p className="leading-relaxed mt-3">
            Khách hàng được quyền gửi Khiếu nại tại trang chi tiết đơn để yêu cầu <strong>hoàn tiền toàn phần hoặc hoàn phần tiến độ chưa hoàn thành</strong> trong các trường hợp:
          </p>
          <ul className="list-disc pl-5 space-y-2 mt-2 text-zinc-300">
            <li>Booster tự ý hủy đơn, bỏ dở hoặc trễ hạn cam kết mà không có thỏa thuận gia hạn.</li>
            <li>Booster vi phạm nghiêm trọng quy chế (dùng phần mềm thứ ba, tiêu xài tài sản ingame trái phép).</li>
            <li>Đơn hàng bị tụt điểm/rank so với lúc bàn giao và không được khắc phục đúng thỏa thuận.</li>
            <li><strong>Quy trình & thời hạn xử lý (SLA):</strong> Khi khiếu nại được gửi, hệ thống tự động đóng băng giải ngân. Admin tiếp nhận phản hồi ban đầu trong vòng <strong>2 giờ</strong> và kiểm tra lịch sử trận đấu, log chat để ra quyết định trong vòng <strong>2 – 24 giờ</strong> tùy mức độ phức tạp.</li>
          </ul>
        </>
      ),
    },
    {
      id: 'gioi-han-trach-nhiem',
      title: '6. Giới Hạn Trách Nhiệm & Quyền Sửa Đổi Quy Chế',
      content: (
        <>
          <p className="leading-relaxed">
            LEORANK là nền tảng công nghệ cung cấp giải pháp kết nối và ký quỹ dịch vụ thể thao điện tử độc lập. Chúng tôi không phải là nhà phát hành game (Riot Games, VNG, Garena) và không chịu trách nhiệm đối với các đợt quét thuật toán MMR ngẫu nhiên từ nhà phát hành nếu Booster hoàn toàn thi đấu bằng kỹ năng thuần túy.
          </p>
          <p className="mt-3 leading-relaxed">
            LEORANK bảo lưu quyền cập nhật, bổ sung các điều khoản này vào bất kỳ lúc nào để phù hợp với quy định pháp luật và chuẩn mực an toàn dịch vụ. Phiên bản cập nhật sẽ có hiệu lực ngay khi được công bố trên website.
          </p>
        </>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-white font-sans selection:bg-cyan-500/30 pb-24 relative overflow-hidden">
      <Navbar />

      {/* Background Lighting */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-cyan-600/10 blur-[140px] rounded-full pointer-events-none" />

      <div className="max-w-4xl mx-auto px-6 pt-32 relative z-10">
        <div className="mb-8">
          <BackButton />
        </div>

        {/* Header */}
        <div className="mb-12">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs font-bold uppercase tracking-wider mb-6">
            <FileText className="w-4 h-4 text-cyan-400" /> Cập nhật lần cuối: {currentDate}
          </div>
          <h1 className="text-3xl md:text-5xl font-black mb-4 tracking-tight">Điều Khoản Dịch Vụ & Quy Chế Sàn</h1>
          <p className="text-zinc-400 text-base md:text-lg leading-relaxed">
            Quy định pháp lý, cơ chế ký quỹ Escrow và chuẩn mực vận hành minh bạch tại nền tảng thể thao điện tử LEORANK.
          </p>
        </div>

        {/* Quick Highlights Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-12">
          <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 shadow-sm flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Escrow 100%</div>
              <div className="text-[11px] text-zinc-500">Giữ tiền bảo chứng</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 shadow-sm flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Hoàn Tiền Tuyệt Đối</div>
              <div className="text-[11px] text-zinc-500">Nếu lỗi từ Booster</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 shadow-sm flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">Cấm Tool & Hack</div>
              <div className="text-[11px] text-zinc-500">Khóa vĩnh viễn vi phạm</div>
            </div>
          </div>
        </div>

        {/* Terms Sections */}
        <div className="space-y-6">
          {SECTIONS.map((sec) => (
            <section
              key={sec.id}
              id={sec.id}
              className="bg-zinc-900/70 p-6 md:p-8 rounded-2xl border border-zinc-800/80 shadow-sm hover:border-zinc-700 transition-all"
            >
              <h2 className="text-lg md:text-xl font-bold text-white mb-4 flex items-center gap-2">
                <span className="w-1.5 h-5 rounded-full bg-cyan-400 inline-block" />
                <span>{sec.title}</span>
              </h2>
              <div className="text-sm md:text-base text-zinc-300 leading-relaxed space-y-3">
                {sec.content}
              </div>
            </section>
          ))}
        </div>

        {/* Footer Contact Callout */}
        <div className="mt-12 p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800 text-center text-xs text-zinc-400 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span>Nếu bạn có bất kỳ thắc mắc nào về điều khoản, vui lòng liên hệ Ban Quản Trị.</span>
          <Link
            href="/contact"
            className="text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1 shrink-0"
          >
            <span>Liên hệ hỗ trợ</span>
            <ArrowRight size={13} />
          </Link>
        </div>

      </div>
    </div>
  );
}
