import TmdtPolicyLayout from '@/components/legal/TmdtPolicyLayout';

export const metadata = {
  title: 'Chính sách thanh toán | LEORANK',
  description: 'Chính sách thanh toán trực tiếp theo từng đơn hàng qua VietQR trên nền tảng leorankgg.vn.',
};

export default function ChinhSachThanhToanPage() {
  return (
    <TmdtPolicyLayout
      badge="CHÍNH SÁCH CÔNG BỐ • MỤC 4"
      title="Chính Sách Về Thanh Toán"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 1. Phương thức thanh toán trực tuyến</h2>
        <p>
          Nền tảng leorankgg.vn áp dụng phương thức <strong className="text-white">thanh toán trực tiếp theo từng đơn hàng (Order-Based Checkout)</strong> qua chuyển khoản ngân hàng / quét mã VietQR tự động đối soát. Nền tảng không thu tiền nạp ví trả trước của khách hàng.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 2. Tài khoản ngân hàng nhận thanh toán chính thức</h2>
        <div className="overflow-x-auto rounded-xl border border-zinc-800">
          <table className="w-full text-left text-xs sm:text-sm">
            <tbody className="divide-y divide-zinc-800">
              <tr>
                <th className="p-3 bg-zinc-950 text-zinc-300 w-1/3">Ngân hàng thụ hưởng</th>
                <td className="p-3 text-white font-medium">Ngân hàng TMCP Quân Đội (MB Bank)</td>
              </tr>
              <tr>
                <th className="p-3 bg-zinc-950 text-zinc-300">Số tài khoản</th>
                <td className="p-3 text-cyan-300 font-mono font-bold">0000716679906</td>
              </tr>
              <tr>
                <th className="p-3 bg-zinc-950 text-zinc-300">Tên chủ tài khoản</th>
                <td className="p-3 text-white font-bold">TRAN VAN CHIEN</td>
              </tr>
              <tr>
                <th className="p-3 bg-zinc-950 text-zinc-300">Nội dung chuyển khoản</th>
                <td className="p-3">Mã thanh toán riêng của từng đơn hàng (định dạng <span className="font-mono text-amber-300">LR...</span> hiển thị trên mã QR)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 3. Quy trình xác nhận và an toàn thanh toán</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Mỗi đơn hàng được cấp một mã thanh toán duy nhất (LR...) có thời hạn hiệu lực 30 phút.</li>
          <li>Ngay sau khi khách hàng chuyển khoản đúng số tiền và nội dung, hệ thống đối soát tự động xác nhận trạng thái Đã thanh toán và đưa đơn hàng vào quy trình thực hiện.</li>
          <li>Trường hợp chuyển khoản sai nội dung hoặc lệch số tiền, giao dịch được ghi nhận vào danh sách đối soát để bộ phận hỗ trợ xử lý trong vòng 24 giờ.</li>
        </ul>
      </section>
    </TmdtPolicyLayout>
  );
}
