import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { isSandboxedAppEnv } from '../config/environment-guard';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;
  private resend: Resend | null = null;

  constructor() {
    if (process.env.RESEND_API_KEY) {
      this.resend = new Resend(process.env.RESEND_API_KEY);
    }
    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 8000,
    });
  }

  async sendEmail(
    to: string,
    subject: string,
    html: string,
    attachments?: Array<{ filename: string; content: string | Buffer; contentType?: string }>,
  ): Promise<boolean> {
    // 0. Ngoài Production: chuyển hướng toàn bộ email về hộp thư Dev (hoặc bỏ qua) để không gửi nhầm
    //    cho Khách hàng & Booster thật có trong dữ liệu Staging đồng bộ từ Production.
    if (isSandboxedAppEnv()) {
      const devInbox = (process.env.MAIL_DEV_REDIRECT_TO || '').trim();
      if (!devInbox) {
        this.logger.warn(`[NON-PROD] Bỏ qua gửi email tới ${to} — chưa cấu hình MAIL_DEV_REDIRECT_TO. Tiêu đề: ${subject}`);
        return true;
      }
      subject = `[${(process.env.APP_ENV || 'DEV').toUpperCase()} → ${to}] ${subject}`;
      to = devInbox;
    }

    // 1. Ưu tiên gửi qua Resend HTTPS API (Siêu nhanh <200ms, không bị block/delay cổng SMTP)
    if (this.resend && process.env.RESEND_API_KEY) {
      try {
        const fromEmail = process.env.EMAIL_FROM || 'noreply@leorankgg.vn';
        const { data, error } = await this.resend.emails.send({
          from: `LEORANK <${fromEmail}>`,
          to: [to],
          subject,
          html,
          ...(attachments && attachments.length > 0
            ? {
                attachments: attachments.map((a) => ({
                  filename: a.filename,
                  content: typeof a.content === 'string' ? Buffer.from(a.content, 'utf8') : a.content,
                })),
              }
            : {}),
        });

        if (!error && data?.id) {
          this.logger.log(`Email successfully sent via Resend to ${to} (ID: ${data.id})`);
          return true;
        }
        if (error) {
          this.logger.warn(`Resend API returned error, falling back to Gmail SMTP: ${JSON.stringify(error)}`);
        }
      } catch (resendErr) {
        this.logger.warn('Resend exception, falling back to Gmail SMTP:', resendErr);
      }
    }

    // 2. Fallback sang Gmail SMTP
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      this.logger.warn('Missing EMAIL_USER or EMAIL_PASS. Email sending skipped.');
      return false;
    }
    try {
      await this.transporter.sendMail({
        from: `"LEORANK System" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html,
        ...(attachments && attachments.length > 0 ? { attachments } : {}),
      });
      this.logger.log(`Email successfully sent via Gmail SMTP to ${to}`);
      return true;
    } catch (error) {
      this.logger.error(`Error sending email to ${to}:`, error);
      return false;
    }
  }

  async sendCoachingScheduleEmail(params: {
    to: string;
    recipientName: string;
    orderCode: string;
    orderId: string;
    gameName: string;
    coachingLabel: string;
    startAt: Date;
    hours: number;
    unit: string;
    discordId?: string;
    icsContent: string;
    isRescheduled?: boolean;
  }): Promise<boolean> {
    const frontendUrl = process.env.FRONTEND_URL || 'https://www.leorankgg.vn';
    const orderUrl = `${frontendUrl}/orders/${params.orderCode || params.orderId}`;
    const timeStr = params.startAt.toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    const subject = params.isRescheduled
      ? `[LEORANK] Lịch Coaching #${params.orderCode} đã được cập nhật (${timeStr})`
      : `[LEORANK] Đã chốt lịch Coaching #${params.orderCode} (${timeStr})`;

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#09090b; color:#f4f4f5; padding:24px; border-radius:16px; max-width:560px; margin:0 auto; border:1px solid #27272a;">
        <h2 style="color:#38bdf8; margin:0 0 12px 0;">${params.isRescheduled ? 'Lịch Coaching 1-1 đã được cập nhật' : 'Lịch Coaching 1-1 đã được xác nhận'}</h2>
        <p style="color:#d4d4d8; font-size:14px; line-height:1.6;">Xin chào <strong>${params.recipientName}</strong>,</p>
        <p style="color:#d4d4d8; font-size:14px; line-height:1.6;">
          Buổi huấn luyện Coaching 1-1 cho đơn <strong>#${params.orderCode}</strong> đã được khóa lịch chính thức:
        </p>
        <div style="background:#18181b; border:1px solid #27272a; border-radius:12px; padding:16px; margin:16px 0; font-size:13px; line-height:1.8;">
          <div><strong>Tựa game:</strong> ${params.gameName}</div>
          <div><strong>Hình thức:</strong> ${params.coachingLabel}</div>
          <div><strong>Thời gian bắt đầu:</strong> <span style="color:#34d399; font-weight:700;">${timeStr} (GMT+7)</span></div>
          <div><strong>Thời lượng:</strong> ${params.hours} ${params.unit}</div>
          ${params.discordId ? `<div><strong>Discord ID:</strong> <code>${params.discordId}</code></div>` : ''}
        </div>
        <p style="color:#a1a1aa; font-size:13px; line-height:1.6;">
          File lịch <strong>leorank-coaching.ics</strong> đã được đính kèm trong email này. Hãy mở file và chọn <strong>Thêm vào Lịch (Google Calendar / Apple Calendar)</strong> để điện thoại tự động đổ chuông báo thức trước 30 phút và 10 phút!
        </p>
        <div style="margin-top:20px;">
          <a href="${orderUrl}" style="display:inline-block; background:#2563eb; color:#ffffff; text-decoration:none; font-weight:700; padding:12px 20px; border-radius:10px; font-size:13px;">Mở đơn hàng &amp; Điểm danh →</a>
        </div>
      </div>
    `;

    return this.sendEmail(params.to, subject, html, [
      {
        filename: `leorank-coaching-${params.orderCode}.ics`,
        content: params.icsContent,
        contentType: 'text/calendar; charset=utf-8; method=PUBLISH',
      },
    ]);
  }

  async sendCoachingReminderEmail(params: {
    to: string;
    recipientName: string;
    orderCode: string;
    orderId: string;
    gameName: string;
    coachingLabel: string;
    startAt: Date;
    minutesLeft: number;
    discordId?: string;
  }): Promise<boolean> {
    const frontendUrl = process.env.FRONTEND_URL || 'https://www.leorankgg.vn';
    const orderUrl = `${frontendUrl}/orders/${params.orderCode || params.orderId}`;
    const timeStr = params.startAt.toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    const subject = `[NHẮC LỊCH] Buổi Coaching #${params.orderCode} bắt đầu sau ${params.minutesLeft} phút!`;
    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#09090b; color:#f4f4f5; padding:24px; border-radius:16px; max-width:560px; margin:0 auto; border:1px solid #f59e0b55;">
        <h2 style="color:#fbbf24; margin:0 0 12px 0;">Buổi Coaching bắt đầu sau ${params.minutesLeft} phút!</h2>
        <p style="color:#d4d4d8; font-size:14px; line-height:1.6;">Xin chào <strong>${params.recipientName}</strong>,</p>
        <p style="color:#d4d4d8; font-size:14px; line-height:1.6;">
          Buổi Coaching 1-1 <strong>${params.gameName}</strong> (${params.coachingLabel}) của đơn <strong>#${params.orderCode}</strong> sẽ bắt đầu lúc <strong>${timeStr} (GMT+7)</strong>.
        </p>
        ${params.discordId ? `<p style="color:#a5b4fc; font-size:13px;">Discord ID liên hệ: <strong>${params.discordId}</strong></p>` : ''}
        <p style="color:#a1a1aa; font-size:13px; line-height:1.6;">
          Vui lòng truy cập trang đơn hàng để bấm <strong>Điểm danh sẵn sàng (Check-in)</strong> và kết nối Discord đúng giờ (thời gian chờ tối đa 15 phút).
        </p>
        <div style="margin-top:20px;">
          <a href="${orderUrl}" style="display:inline-block; background:#10b981; color:#ffffff; text-decoration:none; font-weight:700; padding:12px 20px; border-radius:10px; font-size:13px;">Vào Điểm Danh Ngay →</a>
        </div>
      </div>
    `;
    return this.sendEmail(params.to, subject, html);
  }

  async sendOtpEmail(
    to: string,
    otp: string,
    type: 'VERIFICATION' | 'PASSWORD_RESET' | 'CHANGE_EMAIL' | 'NEW_DEVICE_LOGIN',
  ): Promise<boolean> {
    const titles = {
      VERIFICATION: 'Xác Thực Tài Khoản LEORANK',
      PASSWORD_RESET: 'Đặt Lại Mật Khẩu LEORANK',
      CHANGE_EMAIL: 'Xác Thực Đổi Email LEORANK',
      NEW_DEVICE_LOGIN: 'Xác Thực Đăng Nhập Thiết Bị Mới',
    };
    const title = titles[type] || 'Mã Xác Thực LEORANK';
    const frontendUrl = process.env.FRONTEND_URL || 'https://www.leorankgg.vn';

    const html = `
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title}</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #090a0f; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #090a0f; padding: 30px 10px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 560px; background-color: #11141d; border-radius: 20px; border: 1px solid #1e2638; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,0.8);">
                <!-- Header Banner -->
                <tr>
                  <td style="background: linear-gradient(135deg, #0d1e3d 0%, #153b6b 50%, #0d1e3d 100%); padding: 36px 30px 28px; text-align: center; border-bottom: 2px solid #2563eb;">
                    <div style="display: inline-block; padding: 6px 16px; background-color: rgba(37,99,235,0.25); border: 1px solid #3b82f6; border-radius: 9999px; margin-bottom: 12px;">
                      <span style="color: #60a5fa; font-size: 11px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase;">LEORANK SECURITY</span>
                    </div>
                    <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">${title}</h1>
                    <p style="margin: 8px 0 0; color: #93c5fd; font-size: 14px;">Bảo vệ an toàn tối đa cho tài khoản của bạn</p>
                  </td>
                </tr>

                <!-- Content Body -->
                <tr>
                  <td style="padding: 32px 30px;">
                    <p style="margin: 0 0 16px; color: #cbd5e1; font-size: 15px; line-height: 1.6;">
                      Xin chào quý khách, hệ thống nhận được yêu cầu xác thực tài khoản tại <strong style="color: #38bdf8;">LEORANK</strong>. Dưới đây là mã xác thực OTP dùng một lần của bạn:
                    </p>

                    <!-- OTP Box -->
                    <div style="margin: 28px 0; background: linear-gradient(180deg, #161c2b 0%, #0c101a 100%); border: 2px dashed #38bdf8; border-radius: 16px; padding: 24px 20px; text-align: center;">
                      <span style="display: block; color: #94a3b8; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 10px;">
                        MÃ XÁC THỰC OTP (5 PHÚT)
                      </span>
                      <div style="font-family: 'Courier New', Courier, monospace; font-size: 38px; font-weight: 900; letter-spacing: 12px; color: #38bdf8; text-shadow: 0 0 20px rgba(56,189,248,0.5); user-select: all; -webkit-user-select: all; padding: 6px 0 6px 12px;">
                        ${otp}
                      </div>
                      <p style="margin: 12px 0 0; color: #64748b; font-size: 12px;">
                        💡 <em>Chạm hoặc nhấp đúp vào dãy số trên để sao chép nhanh</em>
                      </p>
                    </div>

                    <!-- Direct Verify Action Button -->
                    <div style="text-align: center; margin-bottom: 24px;">
                      <a href="${frontendUrl}/login" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #0284c7 0%, #2563eb 100%); color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 700; padding: 12px 32px; border-radius: 12px; box-shadow: 0 4px 15px rgba(37,99,235,0.4); text-transform: uppercase; letter-spacing: 0.5px;">
                        Quay Lại Xác Thực Ngay →
                      </a>
                    </div>

                    <!-- Security Alert -->
                    <div style="background-color: #171c26; border-left: 4px solid #f59e0b; padding: 14px 16px; border-radius: 8px; margin-top: 24px;">
                      <p style="margin: 0; color: #fcd34d; font-size: 12.5px; line-height: 1.5;">
                        ⚠️ <strong>Lưu ý bảo mật:</strong> Tuyệt đối không cung cấp mã OTP này cho bất kỳ ai, kể cả nhân viên tự xưng là BQT LeoRank. Mã có hiệu lực trong vòng <strong>5 phút</strong>.
                      </p>
                    </div>
                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td style="background-color: #0b0e14; padding: 20px 30px; text-align: center; border-top: 1px solid #1a2233;">
                    <p style="margin: 0 0 6px; color: #64748b; font-size: 12px;">
                      LEORANK — Hệ Thống Cày Thuê Game & Esports Top #1 Việt Nam
                    </p>
                    <p style="margin: 0; color: #475569; font-size: 11px;">
                      Nếu bạn không thực hiện yêu cầu này, vui lòng đổi mật khẩu ngay hoặc liên hệ hỗ trợ.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
    return this.sendEmail(to, `[LEORANK] Mã OTP: ${otp} - ${title}`, html);
  }

  /**
   * Email thông báo Đặt Đơn Thành Công gửi tới KHÁCH HÀNG (Customer)
   */
  async sendCustomerOrderSuccessNotification(params: {
    customerEmail: string;
    customerName: string;
    orderId: string;
    orderCode: string;
    gameName: string;
    serviceName: string;
    routeText?: string;
    totalPrice: number;
    assignedBoosterName?: string;
  }): Promise<boolean> {
    const {
      customerEmail,
      customerName,
      orderId,
      orderCode,
      gameName,
      serviceName,
      routeText = '',
      totalPrice,
      assignedBoosterName,
    } = params;

    const frontendUrl = process.env.FRONTEND_URL || 'https://www.leorankgg.vn';
    const orderLink = `${frontendUrl}/orders/${orderId}`;
    const subject = `[LEORANK] 🎉 Xác nhận đơn hàng #${orderCode} - ${gameName}`;

    const html = `
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Đặt Đơn Thành Công</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #090a0f; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #090a0f; padding: 30px 10px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; background-color: #11141d; border-radius: 20px; border: 1px solid #1e2638; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,0.8);">
                <!-- Header Banner -->
                <tr>
                  <td style="background: linear-gradient(135deg, #064e3b 0%, #065f46 50%, #0f172a 100%); padding: 36px 30px; text-align: center; border-bottom: 2px solid #10b981;">
                    <div style="display: inline-block; padding: 6px 16px; background-color: rgba(16,185,129,0.2); border: 1px solid #10b981; border-radius: 9999px; margin-bottom: 12px;">
                      <span style="color: #6ee7b7; font-size: 11px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase;">THANH TOÁN THÀNH CÔNG</span>
                    </div>
                    <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 800;">Đơn Hàng Đã Được Khởi Tạo!</h1>
                    <p style="margin: 8px 0 0; color: #a7f3d0; font-size: 14px;">Hệ thống Escrow Hold đang bảo vệ 100% tiền cọc của bạn</p>
                  </td>
                </tr>

                <!-- Content Body -->
                <tr>
                  <td style="padding: 32px 30px;">
                    <p style="margin: 0 0 16px; color: #f1f5f9; font-size: 16px;">
                      Xin chào <strong style="color: #38bdf8;">${customerName}</strong>,
                    </p>
                    <p style="margin: 0 0 24px; color: #94a3b8; font-size: 14px; line-height: 1.6;">
                      Cảm ơn bạn đã tin tưởng dịch vụ tại <strong>LEORANK</strong>. Đơn hàng của bạn đã được thanh toán và kích hoạt thành công trên hệ thống.
                    </p>

                    <!-- Order Summary Card -->
                    <div style="background-color: #161c28; border: 1px solid #283347; border-radius: 14px; padding: 20px 22px; margin-bottom: 26px;">
                      <table width="100%" cellspacing="0" cellpadding="8" border="0" style="font-size: 13.5px;">
                        <tr style="border-bottom: 1px solid #202a3c;">
                          <td style="color: #94a3b8; width: 35%;">Mã đơn hàng:</td>
                          <td style="color: #38bdf8; font-weight: 700; text-align: right; font-family: monospace; font-size: 15px;">#${orderCode}</td>
                        </tr>
                        <tr style="border-bottom: 1px solid #202a3c;">
                          <td style="color: #94a3b8;">Tựa game:</td>
                          <td style="color: #ffffff; font-weight: 600; text-align: right;">${gameName}</td>
                        </tr>
                        <tr style="border-bottom: 1px solid #202a3c;">
                          <td style="color: #94a3b8;">Dịch vụ:</td>
                          <td style="color: #ffffff; font-weight: 600; text-align: right;">${serviceName} ${routeText}</td>
                        </tr>
                        <tr style="border-bottom: 1px solid #202a3c;">
                          <td style="color: #94a3b8;">Booster phụ trách:</td>
                          <td style="color: #a78bfa; font-weight: 600; text-align: right;">
                            ${assignedBoosterName ? `@${assignedBoosterName}` : 'Đang ghép Booster ưu tú...'}
                          </td>
                        </tr>
                        <tr>
                          <td style="color: #94a3b8; font-size: 14px; font-weight: 600;">Tổng thanh toán:</td>
                          <td style="color: #34d399; font-weight: 800; font-size: 17px; text-align: right;">
                            ${totalPrice.toLocaleString('vi-VN')} đ
                          </td>
                        </tr>
                      </table>
                    </div>

                    <!-- CTA Action Button -->
                    <div style="text-align: center; margin: 30px 0;">
                      <a href="${orderLink}" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #059669 0%, #10b981 100%); color: #ffffff; text-decoration: none; font-size: 14.5px; font-weight: 800; padding: 14px 34px; border-radius: 12px; box-shadow: 0 4px 20px rgba(16,185,129,0.4); text-transform: uppercase; letter-spacing: 0.5px;">
                        Theo Dõi Tiến Độ Đơn Hàng →
                      </a>
                    </div>

                    <!-- Escrow Protection Guarantee -->
                    <div style="background-color: #121926; border: 1px solid #1f2c42; border-radius: 10px; padding: 14px 16px;">
                      <p style="margin: 0; color: #94a3b8; font-size: 12px; line-height: 1.5;">
                        🛡️ <strong>Chính sách bảo vệ quyền lợi 100%:</strong> Số tiền của bạn sẽ được giữ an toàn tại hệ thống Escrow và chỉ được thanh toán cho Booster khi bạn xác nhận hoàn thành đơn và hài lòng tuyệt đối.
                      </p>
                    </div>
                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td style="background-color: #0b0e14; padding: 20px 30px; text-align: center; border-top: 1px solid #1a2233;">
                    <p style="margin: 0 0 6px; color: #64748b; font-size: 12px;">
                      LEORANK — Hệ Thống Cày Thuê Game & Esports Uy Tín Hàng Đầu
                    </p>
                    <p style="margin: 0; color: #475569; font-size: 11px;">
                      Mọi thắc mắc vui lòng liên hệ bộ phận Hỗ Trợ Khách Hàng qua Hotline hoặc LiveChat trên website.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
    return this.sendEmail(customerEmail, subject, html);
  }

  /**
   * Email thông báo Đơn Hàng Mới gửi tới BOOSTER
   */
  async sendNewOrderNotification(
    boosterEmail: string,
    boosterName: string,
    orderId: string,
    serviceType: string,
    earnings: number,
    orderCodeOverride?: string,
  ): Promise<boolean> {
    const orderCode = orderCodeOverride || orderId.slice(-6).toUpperCase();
    const subject = `[LEORANK] 🚀 Bạn nhận được đơn hàng mới #${orderCode}`;
    const frontendUrl = process.env.FRONTEND_URL || 'https://www.leorankgg.vn';

    const html = `
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Đơn Hàng Mới Cho Booster</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #090a0f; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #090a0f; padding: 30px 10px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 580px; background-color: #11141d; border-radius: 20px; border: 1px solid #1e2638; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,0.8);">
                <!-- Header Banner -->
                <tr>
                  <td style="background: linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #1e1b4b 100%); padding: 36px 30px; text-align: center; border-bottom: 2px solid #6366f1;">
                    <div style="display: inline-block; padding: 6px 16px; background-color: rgba(99,102,241,0.25); border: 1px solid #6366f1; border-radius: 9999px; margin-bottom: 12px;">
                      <span style="color: #a5b4fc; font-size: 11px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase;">BOOSTER ASSIGNMENT</span>
                    </div>
                    <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 800;">🚀 Bạn Có Đơn Cày Mới!</h1>
                    <p style="margin: 8px 0 0; color: #c7d2fe; font-size: 14px;">Khách hàng đang chờ bạn nhận đơn và liên hệ</p>
                  </td>
                </tr>

                <!-- Content Body -->
                <tr>
                  <td style="padding: 32px 30px;">
                    <p style="margin: 0 0 16px; color: #f1f5f9; font-size: 16px;">
                      Xin chào Booster <strong style="color: #818cf8;">${boosterName}</strong>,
                    </p>
                    <p style="margin: 0 0 22px; color: #94a3b8; font-size: 14px; line-height: 1.6;">
                      Bạn vừa được chỉ định một đơn hàng cày thuê mới. Hãy kiểm tra thông tin và xác nhận bắt đầu sớm nhất có thể.
                    </p>

                    <!-- Order Box -->
                    <div style="background-color: #161c28; border: 1px solid #283347; border-radius: 14px; padding: 20px 22px; margin-bottom: 26px;">
                      <table width="100%" cellspacing="0" cellpadding="8" border="0" style="font-size: 13.5px;">
                        <tr style="border-bottom: 1px solid #202a3c;">
                          <td style="color: #94a3b8; width: 40%;">Mã đơn:</td>
                          <td style="color: #818cf8; font-weight: 700; text-align: right; font-family: monospace; font-size: 15px;">#${orderCode}</td>
                        </tr>
                        <tr style="border-bottom: 1px solid #202a3c;">
                          <td style="color: #94a3b8;">Loại dịch vụ:</td>
                          <td style="color: #ffffff; font-weight: 600; text-align: right;">${serviceType.replace('_', ' ')}</td>
                        </tr>
                        <tr>
                          <td style="color: #94a3b8; font-size: 14px; font-weight: 600;">Thu nhập nhận về:</td>
                          <td style="color: #34d399; font-weight: 800; font-size: 18px; text-align: right;">
                            ${earnings.toLocaleString('vi-VN')} đ
                          </td>
                        </tr>
                      </table>
                    </div>

                    <!-- CTA Button -->
                    <div style="text-align: center; margin: 30px 0;">
                      <a href="${frontendUrl}/booster/jobs" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%); color: #ffffff; text-decoration: none; font-size: 14.5px; font-weight: 800; padding: 14px 34px; border-radius: 12px; box-shadow: 0 4px 20px rgba(99,102,241,0.4); text-transform: uppercase; letter-spacing: 0.5px;">
                        Vào Nhận Đơn Ngay →
                      </a>
                    </div>

                    <p style="margin: 0; color: #64748b; font-size: 12px; text-align: center;">
                      Thời gian phản hồi nhận đơn tối đa: <strong>15 phút</strong> trước khi chuyển giao cho Booster khác.
                    </p>
                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td style="background-color: #0b0e14; padding: 20px 30px; text-align: center; border-top: 1px solid #1a2233;">
                    <p style="margin: 0; color: #64748b; font-size: 12px;">LEORANK Booster Network</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
    return this.sendEmail(boosterEmail, subject, html);
  }

  /**
   * Email thông báo có Đơn Hàng Mới trên Sàn Việc Làm gửi tới các Booster phù hợp
   */
  async sendMarketplaceOrderNotification(params: {
    boosterEmail: string;
    boosterName: string;
    orderCode: string;
    gameName: string;
    serviceName: string;
    routeText?: string;
    earnings: number;
  }): Promise<boolean> {
    const safeOrderCode = this.escapeHtml(params.orderCode);
    const safeBoosterName = this.escapeHtml(params.boosterName || 'Booster');
    const safeGameName = this.escapeHtml(params.gameName || 'LOL');
    const safeServiceName = this.escapeHtml(params.serviceName || 'Cày thuê');
    const safeRouteText = params.routeText ? this.escapeHtml(params.routeText) : '';
    const frontendUrl = process.env.FRONTEND_URL || 'https://www.leorankgg.vn';
    const subject = `[LEORANK] Sàn Việc Làm có đơn ${params.gameName} mới #${params.orderCode}`;

    const html = `
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Đơn Hàng Mới Trên Sàn Việc Làm</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #090a0f; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #090a0f; padding: 30px 10px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 580px; background-color: #11141d; border-radius: 20px; border: 1px solid #1e2638; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,0.8);">
                <tr>
                  <td style="background: linear-gradient(135deg, #064e3b 0%, #065f46 50%, #064e3b 100%); padding: 32px 30px; text-align: center; border-bottom: 2px solid #10b981;">
                    <div style="display: inline-block; padding: 6px 16px; background-color: rgba(16,185,129,0.2); border: 1px solid #10b981; border-radius: 9999px; margin-bottom: 12px;">
                      <span style="color: #6ee7b7; font-size: 11px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase;">JOB MARKETPLACE</span>
                    </div>
                    <h1 style="margin: 0; color: #ffffff; font-size: 22px; font-weight: 800;">Đơn Hàng Mới Trên Sàn Việc Làm!</h1>
                    <p style="margin: 8px 0 0; color: #a7f3d0; font-size: 14px;">Đơn phù hợp với tựa game bạn đang kích hoạt nhận việc</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 28px 30px;">
                    <p style="margin: 0 0 14px; color: #f1f5f9; font-size: 15px;">
                      Xin chào Booster <strong style="color: #34d399;">${safeBoosterName}</strong>,
                    </p>
                    <p style="margin: 0 0 20px; color: #94a3b8; font-size: 14px; line-height: 1.6;">
                      Một đơn hàng mới vừa được đăng lên <strong>Sàn Việc Làm</strong>. Hãy vào kiểm tra và nhận đơn sớm trước khi Booster khác nhận mất!
                    </p>
                    <div style="background-color: #161c28; border: 1px solid #283347; border-radius: 14px; padding: 18px 20px; margin-bottom: 24px;">
                      <table width="100%" cellspacing="0" cellpadding="8" border="0" style="font-size: 13.5px;">
                        <tr style="border-bottom: 1px solid #202a3c;">
                          <td style="color: #94a3b8; width: 40%;">Mã đơn:</td>
                          <td style="color: #34d399; font-weight: 700; text-align: right; font-family: monospace; font-size: 15px;">#${safeOrderCode}</td>
                        </tr>
                        <tr style="border-bottom: 1px solid #202a3c;">
                          <td style="color: #94a3b8;">Tựa game:</td>
                          <td style="color: #ffffff; font-weight: 600; text-align: right;">${safeGameName}</td>
                        </tr>
                        <tr style="border-bottom: 1px solid #202a3c;">
                          <td style="color: #94a3b8;">Dịch vụ:</td>
                          <td style="color: #ffffff; font-weight: 600; text-align: right;">${safeServiceName}${safeRouteText}</td>
                        </tr>
                        <tr>
                          <td style="color: #94a3b8; font-size: 14px; font-weight: 600;">Thu nhập dự kiến:</td>
                          <td style="color: #34d399; font-weight: 800; font-size: 18px; text-align: right;">
                            ${Math.round(Number(params.earnings || 0)).toLocaleString('vi-VN')} đ
                          </td>
                        </tr>
                      </table>
                    </div>
                    <div style="text-align: center; margin: 26px 0 18px;">
                      <a href="${frontendUrl}/booster/jobs" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #059669 0%, #10b981 100%); color: #ffffff; text-decoration: none; font-size: 14.5px; font-weight: 800; padding: 14px 34px; border-radius: 12px; box-shadow: 0 4px 20px rgba(16,185,129,0.35); text-transform: uppercase; letter-spacing: 0.5px;">
                        Mở Sàn Việc Làm →
                      </a>
                    </div>
                    <p style="margin: 0; color: #64748b; font-size: 12px; text-align: center;">
                      Ai nhận trước sẽ được giao đơn trước. Bạn có thể tắt trạng thái Sẵn sàng trong hồ sơ Booster nếu muốn tạm nghỉ.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="background-color: #0b0e14; padding: 18px 30px; text-align: center; border-top: 1px solid #1a2233;">
                    <p style="margin: 0; color: #64748b; font-size: 12px;">LEORANK Booster Network</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
    return this.sendEmail(params.boosterEmail, subject, html);
  }

  /**
   * Email Ping Booster khi khách hàng đang ở màn đặt đơn và muốn gọi Booster online nhận việc
   */
  async sendBoosterPingEmail(params: {
    boosterEmail: string;
    boosterName: string;
    customerName: string;
    gameName: string;
    serviceName: string;
  }): Promise<boolean> {
    const frontendUrl = process.env.FRONTEND_URL || 'https://www.leorankgg.vn';
    const esc = (v: string) =>
      String(v || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    const safeBooster = esc(params.boosterName || 'Booster');
    const safeCustomer = esc(params.customerName || 'Khách hàng');
    const safeGame = esc(params.gameName || 'Game');
    const safeService = esc(params.serviceName || 'Cày thuê');

    const subject = `[LEORANK GG] ⚡ Khách hàng @${safeCustomer} đang chờ bạn nhận đơn ${safeGame}`;
    const html = `
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Khách Hàng Đang Chờ Bạn</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #090a0f; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #090a0f; padding: 30px 10px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 580px; background-color: #11141d; border-radius: 20px; border: 1px solid #1e2638; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,0.8);">
                <tr>
                  <td style="background: linear-gradient(135deg, #422006 0%, #78350f 50%, #422006 100%); padding: 32px 30px; text-align: center; border-bottom: 2px solid #f59e0b;">
                    <div style="display: inline-block; padding: 6px 16px; background-color: rgba(245,158,11,0.2); border: 1px solid #f59e0b; border-radius: 9999px; margin-bottom: 12px;">
                      <span style="color: #fcd34d; font-size: 11px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase;">CUSTOMER PING</span>
                    </div>
                    <h1 style="margin: 0; color: #ffffff; font-size: 22px; font-weight: 800;">⚡ Có Khách Đang Chờ Bạn Đặt Đơn!</h1>
                    <p style="margin: 8px 0 0; color: #fde68a; font-size: 14px;">Mở web ngay để chuyển sang trạng thái Đã sẵn sàng</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 30px;">
                    <p style="margin: 0 0 16px; color: #f1f5f9; font-size: 15px;">
                      Xin chào Booster <strong style="color: #fbbf24;">${safeBooster}</strong>,
                    </p>
                    <p style="margin: 0 0 20px; color: #94a3b8; font-size: 14px; line-height: 1.6;">
                      Khách hàng <strong style="color: #ffffff;">@${safeCustomer}</strong> đang ở trang đặt đơn và muốn chọn bạn thực hiện dịch vụ dưới đây. Hiện tại hệ thống đang hiển thị bạn ở trạng thái <strong style="color: #fbbf24;">Chưa sẵn sàng</strong> (ngoại tuyến).
                    </p>
                    <div style="background-color: #161c28; border: 1px solid #283347; border-radius: 14px; padding: 18px 20px; margin-bottom: 24px;">
                      <table width="100%" cellspacing="0" cellpadding="6" border="0" style="font-size: 13.5px;">
                        <tr>
                          <td style="color: #94a3b8;">Tựa game:</td>
                          <td style="color: #ffffff; font-weight: 700; text-align: right;">${safeGame}</td>
                        </tr>
                        <tr>
                          <td style="color: #94a3b8;">Dịch vụ quan tâm:</td>
                          <td style="color: #34d399; font-weight: 700; text-align: right;">${safeService}</td>
                        </tr>
                      </table>
                    </div>
                    <div style="text-align: center; margin: 24px 0 16px;">
                      <a href="${frontendUrl}/booster/jobs" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%); color: #090a0f; text-decoration: none; font-size: 14px; font-weight: 800; padding: 14px 32px; border-radius: 12px; text-transform: uppercase; letter-spacing: 0.5px;">
                        Mở Web & Sẵn Sàng Nhận Đơn →
                      </a>
                    </div>
                    <p style="margin: 0; color: #64748b; font-size: 12px; text-align: center;">
                      Ngay khi bạn truy cập website, trạng thái trên tất cả tựa game và dịch vụ sẽ tự động chuyển sang <strong>Đã sẵn sàng</strong>.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
    return this.sendEmail(params.boosterEmail, subject, html);
  }

  private escapeHtml(raw: string): string {
    return String(raw ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private escapeHtmlWithBreaks(raw: string): string {
    return this.escapeHtml(raw).replace(/\r?\n/g, '<br />');
  }

  private sanitizeHttpUrl(raw?: string): string | null {
    if (!raw) return null;
    const trimmed = String(raw).trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return null;
  }

  /**
   * Email Broadcast thông báo Sự Kiện & Trạng thái Bật/Tắt toàn sàn (Giữ chân khách hàng)
   */
  async sendEventBroadcastEmail(params: {
    to: string;
    username: string;
    eventTitle: string;
    description: string;
    rules?: string;
    bannerUrl?: string;
    ctaLink?: string;
    eventStatus?: string;
    triggerAction?: 'ACTIVATED' | 'PAUSED' | 'BROADCAST';
  }): Promise<boolean> {
    const {
      to,
      username,
      eventTitle,
      description,
      rules,
      bannerUrl,
      ctaLink,
      eventStatus,
      triggerAction = 'BROADCAST',
    } = params;
    const frontendUrl = (process.env.FRONTEND_URL || 'https://www.leorankgg.vn').replace(/\/+$/, '');
    const rawLink = ctaLink
      ? ctaLink.startsWith('http://') || ctaLink.startsWith('https://')
        ? ctaLink
        : `${frontendUrl}${ctaLink.startsWith('/') ? ctaLink : `/${ctaLink}`}`
      : `${frontendUrl}/#events`;
    const safeLink = this.escapeHtml(this.sanitizeHttpUrl(rawLink) || `${frontendUrl}/#events`);
    const safeBannerUrl = this.sanitizeHttpUrl(bannerUrl);
    const safeTitle = this.escapeHtml(eventTitle);
    const safeUsername = this.escapeHtml(username || 'Game thủ');
    const safeDescription = this.escapeHtmlWithBreaks(description || '');
    const safeRules = rules ? this.escapeHtmlWithBreaks(rules) : '';

    const isPaused = triggerAction === 'PAUSED' || eventStatus === 'ENDED';
    const isActivated = triggerAction === 'ACTIVATED';

    const subject =
      triggerAction === 'PAUSED'
        ? `[LEORANK THÔNG BÁO] Tạm dừng sự kiện: ${eventTitle}`
        : isPaused
          ? `[LEORANK THÔNG BÁO] Sự kiện (Tạm dừng): ${eventTitle}`
          : isActivated
            ? `[LEORANK SỰ KIỆN] Chính thức mở: ${eventTitle}`
            : `[LEORANK HOT] ${eventTitle}`;

    const badgeText =
      triggerAction === 'PAUSED'
        ? 'THÔNG BÁO TẠM DỪNG SỰ KIỆN'
        : isPaused
          ? 'THÔNG BÁO SỰ KIỆN • ĐANG TẠM DỪNG'
          : isActivated
            ? 'SỰ KIỆN CHÍNH THỨC MỞ'
            : 'SỰ KIỆN ĐẶC BIỆT';

    const headerGradient = isPaused
      ? 'linear-gradient(135deg, #4c0519 0%, #881337 50%, #18181b 100%)'
      : isActivated
        ? 'linear-gradient(135deg, #064e3b 0%, #0e7490 50%, #1e1b4b 100%)'
        : 'linear-gradient(135deg, #7c2d12 0%, #b45309 50%, #1e1b4b 100%)';

    const badgeStyle = isPaused
      ? 'background-color: rgba(244,63,94,0.18); border: 1px solid #f43f5e; color: #fda4af;'
      : isActivated
        ? 'background-color: rgba(16,185,129,0.2); border: 1px solid #10b981; color: #6ee7b7;'
        : 'background-color: rgba(245,158,11,0.2); border: 1px solid #f59e0b; color: #fbbf24;';

    const statusNoticeHtml = isPaused
      ? `<div style="background-color: #27111a; border: 1px solid rgba(244,63,94,0.45); border-left: 4px solid #f43f5e; padding: 14px 16px; border-radius: 10px; margin-bottom: 20px;">
          <p style="margin: 0; color: #fecdd3; font-size: 13px; line-height: 1.6;">
            <strong>Trạng thái hiện tại:</strong> Sự kiện này hiện đang được <strong>tạm dừng / đóng đăng ký mới</strong> trên hệ thống LeoRank. Mọi ưu đãi đã ghi nhận trên đơn hàng hợp lệ trước đó vẫn được bảo toàn đầy đủ.
          </p>
        </div>`
      : isActivated
        ? `<div style="background-color: #0b241d; border: 1px solid rgba(16,185,129,0.45); border-left: 4px solid #10b981; padding: 14px 16px; border-radius: 10px; margin-bottom: 20px;">
            <p style="margin: 0; color: #a7f3d0; font-size: 13px; line-height: 1.6;">
              <strong>Trạng thái hiện tại:</strong> Sự kiện đã <strong>chính thức kích hoạt</strong> trên hệ thống LeoRank. Hãy đọc thể lệ và bấm tham gia ngay để không bỏ lỡ ưu đãi từ ngân sách hệ thống!
            </p>
          </div>`
        : '';

    const ctaText = isPaused
      ? 'Xem Thông Tin & Sự Kiện Khác →'
      : 'Tham Gia Nhận Ưu Đãi Ngay →';

    const ctaStyle = isPaused
      ? 'background: linear-gradient(135deg, #334155 0%, #475569 100%); color: #ffffff; box-shadow: 0 4px 16px rgba(51,65,85,0.4);'
      : isActivated
        ? 'background: linear-gradient(135deg, #059669 0%, #06b6d4 100%); color: #ffffff; box-shadow: 0 4px 20px rgba(6,182,212,0.4);'
        : 'background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%); color: #000000; box-shadow: 0 4px 20px rgba(245,158,11,0.4);';

    const html = `
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${safeTitle}</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #090a0f; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #090a0f; padding: 30px 10px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; background-color: #11141d; border-radius: 20px; border: 1px solid #1e2638; overflow: hidden; box-shadow: 0 20px 50px rgba(0,0,0,0.8);">
                ${
                  safeBannerUrl
                    ? `<tr>
                        <td>
                          <img src="${this.escapeHtml(safeBannerUrl)}" alt="${safeTitle}" style="width: 100%; max-height: 260px; object-fit: cover; display: block;" />
                        </td>
                      </tr>`
                    : ''
                }
                <!-- Header Banner -->
                <tr>
                  <td style="background: ${headerGradient}; padding: 30px; text-align: center;">
                    <div style="display: inline-block; padding: 6px 16px; ${badgeStyle} border-radius: 9999px; margin-bottom: 10px;">
                      <span style="font-size: 11px; font-weight: 800; letter-spacing: 1.8px; text-transform: uppercase;">${badgeText}</span>
                    </div>
                    <h1 style="margin: 0; color: #ffffff; font-size: 22px; font-weight: 800;">${safeTitle}</h1>
                  </td>
                </tr>

                <!-- Content Body -->
                <tr>
                  <td style="padding: 30px;">
                    <p style="margin: 0 0 16px; color: #f1f5f9; font-size: 15px;">
                      Xin chào <strong style="color: #38bdf8;">${safeUsername}</strong>,
                    </p>
                    ${statusNoticeHtml}
                    <p style="margin: 0 0 20px; color: #cbd5e1; font-size: 14px; line-height: 1.6;">
                      ${safeDescription}
                    </p>

                    ${
                      safeRules
                        ? `<div style="background-color: #161c28; border-left: 4px solid #f59e0b; padding: 14px 16px; border-radius: 8px; margin-bottom: 24px;">
                            <p style="margin: 0; color: #fcd34d; font-size: 12.5px; line-height: 1.5;">
                              <strong>Thể lệ &amp; Điều kiện:</strong> ${safeRules}
                            </p>
                          </div>`
                        : ''
                    }

                    <!-- CTA Button -->
                    <div style="text-align: center; margin: 30px 0 10px;">
                      <a href="${safeLink}" target="_blank" rel="noopener noreferrer" style="display: inline-block; ${ctaStyle} text-decoration: none; font-size: 14.5px; font-weight: 800; padding: 14px 36px; border-radius: 12px; text-transform: uppercase; letter-spacing: 0.5px;">
                        ${ctaText}
                      </a>
                    </div>
                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td style="background-color: #0b0e14; padding: 20px 30px; text-align: center; border-top: 1px solid #1a2233;">
                    <p style="margin: 0 0 4px; color: #64748b; font-size: 12px;">LEORANK — Hệ Thống Esports Hàng Đầu</p>
                    <p style="margin: 0; color: #475569; font-size: 11px;">Bạn nhận được email này vì là thành viên đăng ký tại leorankgg.vn</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
    return this.sendEmail(to, subject, html);
  }

  /**
   * Gửi email cảnh báo Booster khi lâu ngày không hoạt động, kèm hạn phản hồi trước khi khóa tạm thời.
   */
  async sendBoosterInactivityWarningEmail(params: {
    to: string;
    username: string;
    daysInactive: number;
    inactivityThresholdLabel: string;
    responseWindowDays: number;
    responseDeadlineAt: Date;
    lastOrderAt?: Date | null;
    customNote?: string;
  }): Promise<boolean> {
    const frontendUrl = (process.env.FRONTEND_URL || 'https://www.leorankgg.vn').replace(/\/+$/, '');
    const jobsLink = `${frontendUrl}/booster/jobs`;
    const safeUsername = this.escapeHtml(params.username || 'Booster');
    const safeThreshold = this.escapeHtml(params.inactivityThresholdLabel);
    const safeCustomNote = params.customNote ? this.escapeHtml(params.customNote.trim()) : '';
    const lastOrderStr = params.lastOrderAt
      ? new Date(params.lastOrderAt).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
      : 'Chưa từng nhận đơn';
    const deadlineStr = new Date(params.responseDeadlineAt).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'Asia/Ho_Chi_Minh',
    });

    const subject = `[LEORANK] Cảnh báo tài khoản Booster không hoạt động — Vui lòng phản hồi trong ${params.responseWindowDays} ngày`;

    const html = `
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${this.escapeHtml(subject)}</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #090a0f; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #090a0f; padding: 28px 12px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 560px; background-color: #11141d; border-radius: 20px; border: 1px solid #1e2638; overflow: hidden;">
                <tr>
                  <td style="background: linear-gradient(135deg, #271a07 0%, #11141d 100%); padding: 28px 28px 22px; text-align: center; border-bottom: 2px solid #f59e0b;">
                    <div style="display: inline-block; padding: 5px 14px; background-color: rgba(245,158,11,0.16); border: 1px solid #f59e0b; border-radius: 9999px; margin-bottom: 12px;">
                      <span style="color: #fbbf24; font-size: 11px; font-weight: 800; letter-spacing: 1.4px;">CẢNH BÁO TÀI KHOẢN BOOSTER</span>
                    </div>
                    <h1 style="margin: 0; color: #ffffff; font-size: 20px; font-weight: 800;">
                      Tài khoản Booster của bạn đã ${params.daysInactive} ngày không hoạt động
                    </h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 26px 28px;">
                    <p style="margin: 0 0 14px; color: #f1f5f9; font-size: 15px;">
                      Xin chào <strong style="color: #38bdf8;">${safeUsername}</strong>,
                    </p>
                    <p style="margin: 0 0 18px; color: #cbd5e1; font-size: 14px; line-height: 1.6;">
                      Hệ thống LEORANK ghi nhận tài khoản Booster của bạn đã không phát sinh hoạt động nhận đơn trong <strong style="color: #fbbf24;">${params.daysInactive} ngày</strong> (vượt mốc quy định <strong>${safeThreshold}</strong>, đơn gần nhất: <strong>${this.escapeHtml(lastOrderStr)}</strong>).
                    </p>
                    <div style="background-color: #1c1412; border: 1px solid #7f1d1d; border-left: 4px solid #ef4444; border-radius: 10px; padding: 14px 16px; margin-bottom: 18px; font-size: 13px; color: #fecaca; line-height: 1.6;">
                      <div style="font-weight: 800; color: #fca5a5; margin-bottom: 4px;">Yêu cầu phản hồi bắt buộc</div>
                      <div>Vui lòng đăng nhập và bấm <strong>Xác nhận vẫn hoạt động</strong> hoặc nhận đơn mới trước <strong style="color: #ffffff;">${this.escapeHtml(deadlineStr)}</strong> (trong vòng <strong>${params.responseWindowDays} ngày</strong>).</div>
                      <div style="margin-top: 6px;">Nếu quá thời hạn trên mà không có phản hồi, hệ thống sẽ <strong>tự động khóa tạm thời</strong> tài khoản Booster của bạn.</div>
                    </div>
                    ${
                      safeCustomNote
                        ? `<div style="background-color: #161c28; border: 1px solid #334155; border-radius: 10px; padding: 12px 14px; margin-bottom: 18px; font-size: 13px; color: #fde68a;">
                            <strong>Lời nhắn từ Quản trị viên:</strong> ${safeCustomNote}
                           </div>`
                        : ''
                    }
                    <div style="text-align: center; margin: 24px 0 8px;">
                      <a href="${this.escapeHtml(jobsLink)}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: linear-gradient(90deg, #f59e0b, #ea580c); color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 800; padding: 13px 32px; border-radius: 12px;">
                        Xác Nhận Vẫn Hoạt Động Ngay
                      </a>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="background-color: #0b0e14; padding: 16px 28px; text-align: center; border-top: 1px solid #1a2233;">
                    <p style="margin: 0; color: #64748b; font-size: 11.5px;">LEORANK — Nền Tảng Cày Thuê Đa Tựa Game Chuyên Nghiệp</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
    return this.sendEmail(params.to, subject, html);
  }

  /**
   * Gửi email thông báo khi tài khoản Booster bị khóa tạm thời do quá hạn phản hồi cảnh báo.
   */
  async sendBoosterTempLockedEmail(params: {
    to: string;
    username: string;
    daysInactive: number;
    responseWindowDays: number;
    bannedUntil?: Date | null;
    reason: string;
  }): Promise<boolean> {
    const frontendUrl = (process.env.FRONTEND_URL || 'https://www.leorankgg.vn').replace(/\/+$/, '');
    const contactLink = `${frontendUrl}/contact`;
    const safeUsername = this.escapeHtml(params.username || 'Booster');
    const safeReason = this.escapeHtml(params.reason);
    const unlockStr = params.bannedUntil
      ? `đến ${new Date(params.bannedUntil).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}`
      : 'cho đến khi Quản trị viên xét duyệt mở khóa lại';

    const subject = '[LEORANK] Tài khoản Booster của bạn đã bị khóa tạm thời do quá hạn phản hồi';

    const html = `
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${this.escapeHtml(subject)}</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #090a0f; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #090a0f; padding: 28px 12px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 560px; background-color: #11141d; border-radius: 20px; border: 1px solid #3f1d28; overflow: hidden;">
                <tr>
                  <td style="background: linear-gradient(135deg, #2b0f18 0%, #11141d 100%); padding: 28px 28px 22px; text-align: center; border-bottom: 2px solid #ef4444;">
                    <div style="display: inline-block; padding: 5px 14px; background-color: rgba(239,68,68,0.16); border: 1px solid #ef4444; border-radius: 9999px; margin-bottom: 12px;">
                      <span style="color: #fca5a5; font-size: 11px; font-weight: 800; letter-spacing: 1.4px;">KHÓA TẠM THỜI TÀI KHOẢN BOOSTER</span>
                    </div>
                    <h1 style="margin: 0; color: #ffffff; font-size: 20px; font-weight: 800;">
                      Tài khoản đã được chuyển sang trạng thái khóa tạm thời
                    </h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 26px 28px;">
                    <p style="margin: 0 0 14px; color: #f1f5f9; font-size: 15px;">
                      Xin chào <strong style="color: #38bdf8;">${safeUsername}</strong>,
                    </p>
                    <p style="margin: 0 0 16px; color: #cbd5e1; font-size: 14px; line-height: 1.6;">
                      Sau <strong>${params.responseWindowDays} ngày</strong> kể từ thời điểm gửi cảnh báo không hoạt động (${params.daysInactive} ngày), hệ thống chưa nhận được phản hồi từ bạn nên đã áp dụng <strong>khóa tạm thời</strong> tài khoản ${this.escapeHtml(unlockStr)}.
                    </p>
                    <div style="background-color: #18181b; border: 1px solid #27272a; border-left: 4px solid #ef4444; border-radius: 10px; padding: 14px 16px; margin-bottom: 20px; font-size: 13px; color: #e4e4e7; line-height: 1.55;">
                      <strong>Lý do:</strong> ${safeReason}
                    </div>
                    <p style="margin: 0 0 22px; color: #94a3b8; font-size: 13px; line-height: 1.6;">
                      Số dư ví và lịch sử đơn hàng của bạn vẫn được bảo toàn nguyên vẹn. Nếu bạn muốn quay trở lại làm việc, hãy liên hệ Admin để được mở khóa lại tài khoản.
                    </p>
                    <div style="text-align: center; margin: 18px 0 8px;">
                      <a href="${this.escapeHtml(contactLink)}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: linear-gradient(90deg, #2563eb, #06b6d4); color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 800; padding: 13px 32px; border-radius: 12px;">
                        Liên Hệ Admin Mở Khóa
                      </a>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="background-color: #0b0e14; padding: 16px 28px; text-align: center; border-top: 1px solid #1a2233;">
                    <p style="margin: 0; color: #64748b; font-size: 11.5px;">LEORANK — Nền Tảng Cày Thuê Đa Tựa Game Chuyên Nghiệp</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
    return this.sendEmail(params.to, subject, html);
  }

  /**
   * Gửi email thông báo khi Admin mở khóa lại tài khoản Booster.
   */
  async sendBoosterUnlockedEmail(params: { to: string; username: string }): Promise<boolean> {
    const frontendUrl = (process.env.FRONTEND_URL || 'https://www.leorankgg.vn').replace(/\/+$/, '');
    const loginLink = `${frontendUrl}/login`;
    const safeUsername = this.escapeHtml(params.username || 'Booster');
    const subject = '[LEORANK] Tài khoản Booster của bạn đã được mở khóa trở lại';

    const html = `
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${this.escapeHtml(subject)}</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #090a0f; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #090a0f; padding: 28px 12px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 560px; background-color: #11141d; border-radius: 20px; border: 1px solid #14532d; overflow: hidden;">
                <tr>
                  <td style="background: linear-gradient(135deg, #06281c 0%, #11141d 100%); padding: 26px 28px 20px; text-align: center; border-bottom: 2px solid #10b981;">
                    <h1 style="margin: 0; color: #ffffff; font-size: 20px; font-weight: 800;">
                      Tài khoản Booster đã được mở khóa
                    </h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 26px 28px;">
                    <p style="margin: 0 0 14px; color: #f1f5f9; font-size: 15px;">
                      Xin chào <strong style="color: #34d399;">${safeUsername}</strong>,
                    </p>
                    <p style="margin: 0 0 22px; color: #cbd5e1; font-size: 14px; line-height: 1.6;">
                      Quản trị viên đã mở khóa tạm thời tài khoản Booster của bạn. Bạn có thể đăng nhập lại và tiếp tục nhận đơn trên Sàn Việc Làm LEORANK ngay bây giờ.
                    </p>
                    <div style="text-align: center;">
                      <a href="${this.escapeHtml(loginLink)}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: linear-gradient(90deg, #059669, #10b981); color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 800; padding: 13px 32px; border-radius: 12px;">
                        Đăng Nhập Ngay
                      </a>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;
    return this.sendEmail(params.to, subject, html);
  }
}

