import TmdtPolicyLayout from '@/components/legal/TmdtPolicyLayout';

export const metadata = {
  title: 'Chính sách giá dịch vụ | LEORANK',
  description: 'Quy định niêm yết giá và minh bạch các khoản cấu thành giá trên nền tảng leorankgg.vn.',
};

export default function ChinhSachGiaPage() {
  return (
    <TmdtPolicyLayout
      badge="CHÍNH SÁCH CÔNG BỐ • MỤC 3"
      title="Chính Sách Giá Dịch Vụ"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 1. Nguyên tắc niêm yết giá</h2>
        <p>
          Toàn bộ giá dịch vụ trên https://www.leorankgg.vn được niêm yết công khai bằng đồng Việt Nam (VNĐ) theo từng tựa game, từng loại hình dịch vụ, bậc hạng/số trận/thời lượng cụ thể và được cập nhật theo thời gian thực ngay tại trang đặt dịch vụ trước khi khách hàng xác nhận tạo đơn.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 2. Quy định về thuế và các khoản cấu thành giá</h2>
        <p>
          Giá niêm yết ban đầu trên danh mục dịch vụ là <strong className="text-white">giá chưa bao gồm thuế</strong>. Tại màn hình xác nhận đặt đơn trước bước thanh toán, hệ thống hiển thị công khai, tách bạch từng khoản cấu thành (giá dịch vụ cơ bản, phí tùy chọn bổ sung nếu có, mức giảm giá/khuyến mãi hợp lệ, thuế/phí nền tảng áp dụng nếu có) và tổng số tiền thanh toán cuối cùng để khách hàng kiểm tra trước khi thanh toán.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">Điều 3. Cam kết không phát sinh chi phí ẩn</h2>
        <p>
          Nền tảng cam kết không thu thêm bất kỳ khoản phí nào ngoài tổng số tiền đã hiển thị tại bước xác nhận đơn hàng, trừ trường hợp phát sinh chênh lệch thông số thực tế do khách hàng khai báo sai trạng thái tài khoản ban đầu (khi đó hệ thống sẽ thông báo rõ phần chênh lệch để khách hàng tự quyết định đồng ý bù hoặc hủy nhận hoàn tiền).
        </p>
      </section>
    </TmdtPolicyLayout>
  );
}
