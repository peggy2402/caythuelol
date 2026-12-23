import TmdtPolicyLayout from '@/components/legal/TmdtPolicyLayout';

export const metadata = {
  title: 'Phương thức cung cấp, chấm dứt dịch vụ & hoàn tiền | LEORANK',
  description: 'Quy trình cung cấp dịch vụ, chấm dứt dịch vụ và chính sách hoàn tiền về tài khoản ngân hàng gốc trên leorankgg.vn.',
};

export default function CungCapChamDutHoanTienPage() {
  return (
    <TmdtPolicyLayout
      badge="CHÍNH SÁCH CÔNG BỐ • MỤC 6"
      title="Phương Thức Cung Cấp Dịch Vụ, Chấm Dứt Dịch Vụ & Hoàn Tiền"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 1. Phương thức cung cấp và bàn giao dịch vụ</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Sau khi thanh toán thành công, đơn hàng được phân phối tới kỹ thuật viên/cộng tác viên đạt chuẩn để thực hiện trực tuyến theo đúng lộ trình/số trận/thời lượng khách hàng đã đặt.</li>
          <li>Khách hàng theo dõi trực tiếp tiến độ, lịch sử trận đấu và trao đổi qua khung chat tích hợp tại trang chi tiết đơn hàng trên https://www.leorankgg.vn.</li>
          <li>Khi đạt mục tiêu đơn hàng, nhân sự thực hiện gửi báo cáo hoàn thành kèm bằng chứng; khách hàng nghiệm thu và xác nhận hoàn tất.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 2. Chính sách chấm dứt hoặc hủy dịch vụ</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Khách hàng được quyền hủy đơn hàng và yêu cầu hoàn tiền 100% trước khi có nhân sự tiếp nhận thực hiện đơn.</li>
          <li>Trường hợp đơn hàng đang thực hiện nhưng một trong các bên không thể tiếp tục vì lý do khách quan (bảo trì dài hạn, sai lệch điều kiện ban đầu), hệ thống đối soát phần tiến độ đã hoàn thành để tính phần chi phí tương ứng và hoàn trả phần chưa thực hiện.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 3. Chính sách hoàn tiền về tài khoản ngân hàng gốc</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Mọi khoản hoàn tiền hợp lệ đều được hoàn trả trực tiếp về <strong className="text-white">tài khoản ngân hàng chính chủ</strong> của khách hàng (không giữ tiền dưới dạng ví nội bộ).</li>
          <li>Thời gian xử lý hoàn tiền: từ <strong className="text-white">01 đến 03 ngày làm việc</strong> kể từ khi yêu cầu hoàn tiền được xác nhận hợp lệ, kèm mã giao dịch chuyển khoản đối soát công khai trên hệ thống.</li>
        </ul>
      </section>
    </TmdtPolicyLayout>
  );
}
