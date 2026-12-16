import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ISystemSetting } from '../../database/schemas/SystemSetting';
import { decryptSecret } from '../../common/utils/crypto.util';
import { MARKETING_BOT_CONFIG_KEY } from '../marketing/marketing-bot.service';

const SITE_URL = 'https://www.leorankgg.vn';
const SUPPORT_HANDLE = '@leorankgg_vn';

@Injectable()
export class TelegramWebhookService {
  private readonly logger = new Logger(TelegramWebhookService.name);

  constructor(
    @InjectModel('SystemSetting') private settingModel: Model<ISystemSetting>,
  ) {}

  private async getBotToken(): Promise<string> {
    try {
      const doc = await this.settingModel
        .findOne({ key: MARKETING_BOT_CONFIG_KEY })
        .lean();
      const enc = doc?.value?.channels?.telegram?.botTokenEnc;
      if (enc) {
        const decrypted = decryptSecret(enc);
        if (decrypted) return decrypted.trim();
      }
    } catch (err: any) {
      this.logger.warn(`Không thể giải mã Telegram botToken từ DB: ${err?.message || err}`);
    }
    return String(process.env.TELEGRAM_BOT_TOKEN || '').trim();
  }

  private async sendMessage(
    token: string,
    chatId: number | string,
    text: string,
    inlineKeyboard?: Array<Array<{ text: string; url?: string; callback_data?: string }>>,
  ): Promise<void> {
    const payload: any = {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    };
    if (inlineKeyboard && inlineKeyboard.length > 0) {
      payload.reply_markup = { inline_keyboard: inlineKeyboard };
    }

    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      this.logger.warn(`Telegram sendMessage lỗi (${res.status}): ${errText}`);
    }
  }

  async handleUpdate(update: any): Promise<{ ok: boolean }> {
    const message = update?.message;
    if (!message || !message.chat?.id) {
      return { ok: true };
    }

    // Chỉ tự động trả lời trong chat riêng (private) hoặc khi gọi lệnh bắt đầu bằng /
    const chatId = message.chat.id;
    const chatType = message.chat.type;
    const rawText = String(message.text || '').trim();
    if (!rawText) return { ok: true };
    if (chatType !== 'private' && !rawText.startsWith('/')) {
      return { ok: true };
    }

    const token = await this.getBotToken();
    if (!token) {
      this.logger.warn('Chưa cấu hình Telegram Bot Token để phản hồi Webhook.');
      return { ok: true };
    }

    const command = rawText.split(/\s+/)[0].split('@')[0].toLowerCase();
    const firstName = message.from?.first_name ? ` ${message.from.first_name}` : '';

    switch (command) {
      case '/start': {
        const text =
          `<b>Chào mừng${firstName} đến với LEORANK GG!</b>\n\n` +
          `Nền tảng <b>Cày Rank • Duo • Coaching đa tựa game</b> hàng đầu Việt Nam (LMHT, Valorant, Liên Quân, ĐTCL, Tốc Chiến, CS2).\n\n` +
          `<b>Các lệnh nhanh bạn có thể dùng:</b>\n` +
          `• /services — Xem danh sách tựa game &amp; đặt dịch vụ\n` +
          `• /deposit — Hướng dẫn nạp tiền VietQR tự động 24/7\n` +
          `• /vip — Xem đặc quyền Hội viên VIP Pass\n` +
          `• /booster — Đăng ký trở thành Booster đối tác\n` +
          `• /help — Trung tâm hỗ trợ &amp; bảo chứng Escrow\n` +
          `• /website — Truy cập trang chủ chính thức\n\n` +
          `Nhân viên Hỗ trợ: <b>${SUPPORT_HANDLE}</b>`;

        await this.sendMessage(token, chatId, text, [
          [
            { text: 'Xem Dịch Vụ & Đặt Đơn', url: `${SITE_URL}/services` },
            { text: 'Nạp Tiền Tự Động', url: `${SITE_URL}/wallet` },
          ],
          [
            { text: 'Hội Viên VIP', url: `${SITE_URL}/vip` },
            { text: 'Đăng Ký Booster', url: `${SITE_URL}/boosters/apply` },
          ],
          [{ text: 'Liên Hệ Hỗ Trợ Trực Tiếp', url: 'https://t.me/leorankgg_vn' }],
        ]);
        break;
      }

      case '/services': {
        const text =
          `<b>DANH SÁCH TỰA GAME &amp; DỊCH VỤ LEORANK GG</b>\n\n` +
          `Chọn tựa game bạn muốn xem bảng giá và đặt đơn ngay:\n` +
          `• <b>Liên Minh Huyền Thoại (LMHT):</b> Cày Rank, Chuỗi Thăng Hạng, Duo, Coaching\n` +
          `• <b>Valorant:</b> Cày Rank Iron → Radiant, Cày Điểm RR, Số Trận Thắng, Coaching\n` +
          `• <b>Liên Quân Mobile (AOV):</b> Leo Sao, Chiến Tướng, Thách Đấu\n` +
          `• <b>Đấu Trường Chân Lý (TFT):</b> Leo Rank, Lọt Top 4 ổn định\n` +
          `• <b>Tốc Chiến (Wild Rift) &amp; CS2:</b> Cày Rank &amp; Premier\n\n` +
          `Mọi đơn hàng đều được bảo vệ 100% bởi cơ chế <b>Bảo chứng Escrow</b>.`;

        await this.sendMessage(token, chatId, text, [
          [
            { text: 'Liên Minh (LMHT)', url: `${SITE_URL}/services/lol` },
            { text: 'Valorant', url: `${SITE_URL}/services/valorant` },
          ],
          [
            { text: 'Liên Quân Mobile', url: `${SITE_URL}/services/aov` },
            { text: 'ĐTCL / TFT', url: `${SITE_URL}/services/tft` },
          ],
          [
            { text: 'Tốc Chiến', url: `${SITE_URL}/services/wildrift` },
            { text: 'Xem Tất Cả Game', url: `${SITE_URL}/services` },
          ],
        ]);
        break;
      }

      case '/deposit': {
        const text =
          `<b>HƯỚNG DẪN NẠP TIỀN TỰ ĐỘNG 24/7 (VIETQR)</b>\n\n` +
          `1. Truy cập mục <b>Ví của tôi</b> trên LEORANK GG.\n` +
          `2. Nhập số tiền muốn nạp → hệ thống tạo mã <b>VietQR</b> kèm nội dung chuyển khoản riêng.\n` +
          `3. Quét mã chuyển khoản — tiền sẽ tự động cộng vào ví sau <b>5 – 15 giây</b> qua cổng đối soát SePay.\n\n` +
          `Nếu sau 3 phút chưa thấy cộng tiền, vui lòng nhắn ngay cho Nhân viên Hỗ trợ: <b>${SUPPORT_HANDLE}</b>.`;

        await this.sendMessage(token, chatId, text, [
          [{ text: 'Mở Ví & Nạp Tiền Ngay', url: `${SITE_URL}/wallet` }],
          [{ text: 'Hỗ Trợ Nạp Tiền', url: 'https://t.me/leorankgg_vn' }],
        ]);
        break;
      }

      case '/booster': {
        const text =
          `<b>TUYỂN DỤNG BOOSTER ĐỐI TÁC LEORANK GG</b>\n\n` +
          `Bạn có trình độ cao ở LMHT, Valorant, Liên Quân, TFT, Tốc Chiến hoặc CS2?\n` +
          `• Chủ động tự thiết lập bảng giá &amp; lịch làm việc 24/7.\n` +
          `• Thanh toán minh bạch, rút tiền nhanh về tài khoản ngân hàng.\n` +
          `• Hệ thống đơn hàng đa tựa game liên tục mỗi ngày.\n\n` +
          `Bấm nút bên dưới để nộp hồ sơ ứng tuyển ngay!`;

        await this.sendMessage(token, chatId, text, [
          [{ text: 'Đăng Ký Trở Thành Booster', url: `${SITE_URL}/boosters/apply` }],
        ]);
        break;
      }

      case '/vip': {
        const text =
          `<b>ĐẶC QUYỀN HỘI VIÊN LEORANK VIP PASS</b>\n\n` +
          `• Giảm giá tự động cho mọi đơn hàng trên toàn hệ thống.\n` +
          `• Ưu tiên ghép Booster hạng cao siêu tốc.\n` +
          `• Miễn phí nhiều tùy chọn mở rộng &amp; hỗ trợ 1-1 ưu tiên.\n\n` +
          `Xem chi tiết các gói VIP Pass ngay bên dưới:`;

        await this.sendMessage(token, chatId, text, [
          [{ text: 'Xem Gói Hội Viên VIP', url: `${SITE_URL}/vip` }],
        ]);
        break;
      }

      case '/website': {
        const text =
          `<b>Trang chủ chính thức LEORANK GG:</b>\n` +
          `${SITE_URL}\n\n` +
          `• Danh sách Booster uy tín: ${SITE_URL}/boosters\n` +
          `• Tin tức &amp; Cẩm nang Meta: ${SITE_URL}/blogs`;

        await this.sendMessage(token, chatId, text, [
          [{ text: 'Mở Website LEORANK GG', url: SITE_URL }],
        ]);
        break;
      }

      case '/help':
      default: {
        const text =
          `<b>TRUNG TÂM HỖ TRỢ LEORANK GG</b>\n\n` +
          `• <b>Bảo chứng Escrow 100%:</b> Tiền đơn hàng được hệ thống giữ an toàn, chỉ giải ngân khi hoàn thành đúng cam kết.\n` +
          `• <b>Nhân viên Hỗ trợ trực tiếp:</b> ${SUPPORT_HANDLE}\n` +
          `• <b>Website:</b> ${SITE_URL}\n\n` +
          `Gõ /services để xem dịch vụ, /deposit để nạp tiền hoặc /booster để đăng ký làm Booster.`;

        await this.sendMessage(token, chatId, text, [
          [
            { text: 'Nhắn Nhân Viên Hỗ Trợ', url: 'https://t.me/leorankgg_vn' },
            { text: 'Xem Dịch Vụ', url: `${SITE_URL}/services` },
          ],
        ]);
        break;
      }
    }

    return { ok: true };
  }
}
