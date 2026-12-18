import { socket } from '@/lib/socket';
import { clearLocalAuthSession } from '@/lib/device-id';

export async function logout() {
  try {
    // 1. Gọi Backend giải phóng active_session_id (để thiết bị khác đăng nhập lại không bị hỏi OTP thừa)
    const token =
      typeof window !== 'undefined'
        ? (() => {
            try {
              return window.localStorage.getItem('token') || '';
            } catch {
              return '';
            }
          })()
        : '';

    if (token) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        keepalive: true,
      }).catch(() => undefined);
    }

    // 2. Ngắt kết nối socket ngay lập tức để Server biết user đã Offline
    if (socket.connected) {
      socket.disconnect();
    }

    // 3. Xóa sạch dữ liệu local & cookie phiên đăng nhập
    clearLocalAuthSession();
    try {
      window.localStorage.removeItem('chat_cache');
    } catch {}
    window.dispatchEvent(new CustomEvent('user-updated'));

    // 4. Chuyển hướng về trang chủ
    window.location.href = '/';
  } catch (error) {
    console.error('Lỗi đăng xuất:', error);
    clearLocalAuthSession();
    window.location.href = '/';
  }
}
