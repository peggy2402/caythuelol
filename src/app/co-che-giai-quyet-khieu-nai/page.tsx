import TmdtPolicyLayout from '@/components/legal/TmdtPolicyLayout';

export const metadata = {
  title: 'Cơ chế giải quyết phản ánh, yêu cầu, khiếu nại | LEORANK',
  description: 'Quy trình tiếp nhận, xử lý khiếu nại và bảng SLA cam kết thời hạn giải quyết trên leorankgg.vn.',
};

export default function GiaiQuyetKhieuNaiPage() {
  return (
    <TmdtPolicyLayout
      badge="CHÍNH SÁCH CÔNG BỐ • MỤC 2"
      title="Phương Thức Tiếp Nhận & Giải Quyết Phản Ánh, Yêu Cầu, Khiếu Nại"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 1. Kênh tiếp nhận chính thức</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Hệ thống gửi khiếu nại trực tuyến tại trang chi tiết đơn hàng trên https://www.leorankgg.vn.</li>
          <li>Hotline / Zalo hỗ trợ trực tiếp: 0862.587.229 (24/7).</li>
          <li>Email tiếp nhận: tranvanchien24022003@gmail.com.</li>
          <li>Địa chỉ liên hệ: TDP Quảng Thanh 3, P. Lê Ích Mộc, TP. Hải Phòng.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 2. Quy trình 04 bước xử lý khiếu nại</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong className="text-white">Bước 1:</strong> Khách hàng gửi khiếu nại kèm mã đơn hàng, mô tả sự cố và bằng chứng (ảnh/video/lịch sử trận đấu).</li>
          <li><strong className="text-white">Bước 2:</strong> Hệ thống tạm khóa trạng thái quyết toán đơn hàng để bảo vệ quyền lợi khách hàng và ghi nhận hồ sơ tranh chấp.</li>
          <li><strong className="text-white">Bước 3:</strong> Bộ phận quản trị đối chiếu dữ liệu hệ thống, nhật ký thi đấu và làm việc với các bên liên quan.</li>
          <li><strong className="text-white">Bước 4:</strong> Ban hành phương án xử lý (tiếp tục hoàn thiện dịch vụ, bù tiến độ hoặc hoàn tiền về tài khoản ngân hàng gốc của khách hàng).</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 3. Cam kết thời hạn phản hồi & giải quyết (SLA)</h2>
        <div className="overflow-x-auto rounded-xl border border-zinc-800">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-zinc-950 text-zinc-200">
              <tr>
                <th className="p-3 border-b border-zinc-800">Loại phản ánh / khiếu nại</th>
                <th className="p-3 border-b border-zinc-800">Phản hồi ban đầu</th>
                <th className="p-3 border-b border-zinc-800">Thời hạn giải quyết tối đa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              <tr>
                <td className="p-3">Sai sót thanh toán / đối soát mã đơn</td>
                <td className="p-3 text-cyan-300">Trong vòng 30 phút</td>
                <td className="p-3">Trong vòng 24 giờ</td>
              </tr>
              <tr>
                <td className="p-3">Khiếu nại tiến độ, chất lượng dịch vụ</td>
                <td className="p-3 text-cyan-300">Trong vòng 02 giờ</td>
                <td className="p-3">Từ 24 giờ đến 48 giờ</td>
              </tr>
              <tr>
                <td className="p-3">Sự cố an toàn tài khoản / tranh chấp phức tạp</td>
                <td className="p-3 text-cyan-300">Trong vòng 01 giờ</td>
                <td className="p-3">Tối đa 03 – 05 ngày làm việc</td>
              </tr>
              <tr>
                <td className="p-3">Yêu cầu hoàn tiền hợp lệ về TK ngân hàng</td>
                <td className="p-3 text-cyan-300">Trong vòng 02 giờ</td>
                <td className="p-3">Từ 01 – 03 ngày làm việc</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </TmdtPolicyLayout>
  );
}
