import TmdtPolicyLayout from '@/components/legal/TmdtPolicyLayout';

export const metadata = {
  title: 'Chính sách bảo mật thông tin cá nhân | LEORANK',
  description: 'Chính sách bảo mật và quy trình 04 bước xử lý dữ liệu cá nhân trên nền tảng leorankgg.vn.',
};

export default function ChinhSachBaoMatPage() {
  return (
    <TmdtPolicyLayout
      badge="CHÍNH SÁCH CÔNG BỐ • MỤC 1"
      title="Chính Sách Bảo Mật Thông Tin Cá Nhân"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 1. Mục đích và phạm vi thu thập thông tin</h2>
        <p>
          Nền tảng leorankgg.vn do cá nhân Trần Văn Chiến vận hành chỉ thu thập các thông tin cần thiết để khởi tạo tài khoản, xác thực đơn hàng, thực hiện dịch vụ theo yêu cầu và hỗ trợ sau bán hàng, bao gồm: họ tên/tên đăng nhập, email, số điện thoại, thông tin tài khoản ngân hàng (khi hoàn tiền hoặc chi trả thù lao), và thông tin tài khoản trò chơi do khách hàng chủ động cung cấp để thực hiện dịch vụ.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 2. Phạm vi sử dụng và thời gian lưu trữ</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Sử dụng để tiếp nhận đơn hàng, đối soát thanh toán theo mã đơn, thông báo tiến độ và giải quyết khiếu nại.</li>
          <li>Thông tin đăng nhập trò chơi (nếu dịch vụ yêu cầu) chỉ được cấp quyền truy cập cho nhân sự thực hiện đơn trong thời gian xử lý và được thu hồi/xóa phiên truy cập ngay sau khi hoàn tất nghiệm thu.</li>
          <li>Dữ liệu giao dịch và chứng từ đối soát được lưu trữ phục vụ nghĩa vụ thuế và giải quyết tranh chấp theo quy định pháp luật Việt Nam, hoặc cho đến khi người dùng có yêu cầu xóa hợp lệ.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 3. Cam kết bảo mật và không chia sẻ trái phép</h2>
        <p>
          Nền tảng không bán, trao đổi hoặc chia sẻ dữ liệu cá nhân của khách hàng cho bên thứ ba vì mục đích thương mại, ngoại trừ trường hợp phối hợp theo yêu cầu hợp pháp của cơ quan nhà nước có thẩm quyền hoặc đối tác đối soát thanh toán/hạ tầng lưu trữ có cam kết bảo mật.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 4. Quy trình 04 bước hạn chế xử lý, chỉnh sửa, xóa dữ liệu</h2>
        <div className="overflow-x-auto rounded-xl border border-zinc-800">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-zinc-950 text-zinc-200">
              <tr>
                <th className="p-3 border-b border-zinc-800">Bước</th>
                <th className="p-3 border-b border-zinc-800">Thực hiện</th>
                <th className="p-3 border-b border-zinc-800">Mô tả chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              <tr>
                <td className="p-3 font-semibold text-cyan-300">Bước 1</td>
                <td className="p-3 font-medium text-white">Gửi yêu cầu</td>
                <td className="p-3">Gửi email tới tranvanchien24022003@gmail.com hoặc liên hệ Hotline 0862.587.229 nêu rõ tài khoản và nội dung yêu cầu.</td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-cyan-300">Bước 2</td>
                <td className="p-3 font-medium text-white">Xác minh chủ thể</td>
                <td className="p-3">Bộ phận hỗ trợ xác minh đúng chủ tài khoản qua email/SĐT đăng ký trong vòng 24 giờ làm việc.</td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-cyan-300">Bước 3</td>
                <td className="p-3 font-medium text-white">Thực thi xử lý</td>
                <td className="p-3">Chỉnh sửa, ẩn danh hoặc xóa dữ liệu cá nhân khỏi hệ thống trong vòng 72 giờ (trừ dữ liệu bắt buộc lưu theo quy định kế toán/thuế).</td>
              </tr>
              <tr>
                <td className="p-3 font-semibold text-cyan-300">Bước 4</td>
                <td className="p-3 font-medium text-white">Thông báo kết quả</td>
                <td className="p-3">Gửi email xác nhận đã hoàn tất xử lý yêu cầu cho khách hàng.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </TmdtPolicyLayout>
  );
}
