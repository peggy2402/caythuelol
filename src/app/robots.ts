import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://www.leorankgg.vn').replace(/\/+$/, '');

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/dashboard/',     // Trang quản lý cá nhân
        '/admin/',         // Trang quản trị hệ thống
        '/booster/',       // Khu vực làm việc nội bộ của Booster
        '/orders/',        // Đơn hàng riêng tư của người dùng
        '/wallet/',        // Ví tiền cá nhân
        '/profile/',       // Hồ sơ cá nhân
        '/checkout/',      // Trang thanh toán đơn
        '/notifications/', // Thông báo cá nhân
        '/favorites/',     // Danh sách yêu thích cá nhân
        '/loyalty/',       // Điểm thưởng trong dashboard
        '/login',          // Trang đăng nhập
        '/register',       // Trang đăng ký
        '/verify-otp',     // Xác thực OTP
        '/forgot-password',
        '/reset-password',
        '/banned',
        '/maintenance',
        '/api/',           // API nội bộ
        '/_next/',         // File build nội bộ
        '/static/',        // File tĩnh nội bộ
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
