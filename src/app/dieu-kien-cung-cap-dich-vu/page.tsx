import TmdtPolicyLayout from '@/components/legal/TmdtPolicyLayout';

export const metadata = {
  title: 'Điều kiện và hạn chế cung cấp dịch vụ | LEORANK',
  description: 'Các điều kiện và hạn chế trong việc cung cấp dịch vụ trên nền tảng leorankgg.vn.',
};

export default function DieuKienCungCapDichVuPage() {
  return (
    <TmdtPolicyLayout
      badge="CHÍNH SÁCH CÔNG BỐ • MỤC 5"
      title="Các Điều Kiện Hoặc Hạn Chế Trong Việc Cung Cấp Dịch Vụ"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 1. Phạm vi và đối tượng cung cấp dịch vụ</h2>
        <p>
          Nền tảng leorankgg.vn cung cấp trực tiếp các dịch vụ hỗ trợ kỹ thuật, huấn luyện (Coaching), chơi cùng (Duo/Kéo rank) và nâng hạng trực tuyến cho người chơi các tựa game được niêm yết công khai trên website.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 2. Điều kiện để khách hàng sử dụng dịch vụ</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Khách hàng phải từ đủ 18 tuổi trở lên hoặc có sự đồng ý của người đại diện theo pháp luật khi giao dịch.</li>
          <li>Tài khoản trò chơi phải đang hoạt động bình thường, không bị khóa, không đang trong thời gian cấm xếp hạng hoặc tranh chấp quyền sở hữu.</li>
          <li>Khách hàng cung cấp trung thực thông số ban đầu (máy chủ, bậc hạng hiện tại, điểm LP/RR/Sao) để hệ thống định giá chính xác.</li>
          <li>Đối với dịch vụ yêu cầu truy cập tài khoản: khách hàng cần tắt hoặc phối hợp xác thực 2 lớp (2FA/OTP) trong thời gian xử lý và không đăng nhập xen ngang khi kỹ thuật viên đang trong trận.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 3. Các hạn chế và trường hợp từ chối cung cấp dịch vụ</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Nền tảng tuyệt đối không sử dụng phần mềm thứ ba can thiệp trái phép (hack, cheat, tool, script) và từ chối mọi yêu cầu gian lận từ phía khách hàng.</li>
          <li>Từ chối phục vụ nếu phát hiện tài khoản có dấu hiệu chiếm đoạt trái phép, gian lận thanh toán hoặc khách hàng có hành vi xúc phạm, đe dọa nhân sự.</li>
          <li>Mọi thông số tiến độ phụ thuộc vào tình trạng tài khoản, máy chủ nhà phát hành game và lịch bảo trì định kỳ của từng tựa game.</li>
        </ul>
      </section>
    </TmdtPolicyLayout>
  );
}
