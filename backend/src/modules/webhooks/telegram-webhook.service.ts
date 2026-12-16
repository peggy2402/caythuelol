import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ISystemSetting } from '../../database/schemas/SystemSetting';
import { IUser, UserRole } from '../../database/schemas/User';
import { IOrder } from '../../database/schemas/Order';
import { ITransaction } from '../../database/schemas/Transaction';
import { decryptSecret } from '../../common/utils/crypto.util';
import { MailService } from '../../common/mail.service';
import { MARKETING_BOT_CONFIG_KEY } from '../marketing/marketing-bot.service';

const SITE_URL = 'https://www.leorankgg.vn';
const SUPPORT_HANDLE = '@leorankgg_vn';

function maskEmail(email: string): string {
  const [local, domain] = String(email || '').split('@');
  if (!local || !domain) return '***';
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

function formatVnd(amount: number | undefined | null): string {
  return `${Math.round(Number(amount || 0)).toLocaleString('vi-VN')} đ`;
}

function escapeHtml(value: string | undefined | null): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

@Injectable()
export class TelegramWebhookService {
  private readonly logger = new Logger(TelegramWebhookService.name);

  constructor(
    @InjectModel('SystemSetting') private settingModel: Model<ISystemSetting>,
    @InjectModel('User') private userModel: Model<IUser>,
    @InjectModel('Order') private orderModel: Model<IOrder>,
    @InjectModel('Transaction') private transactionModel: Model<ITransaction>,
    private mailService: MailService,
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

  private async sendPhoto(
    token: string,
    chatId: number | string,
    photoUrl: string,
    caption: string,
    inlineKeyboard?: Array<Array<{ text: string; url?: string }>>,
  ): Promise<boolean> {
    const payload: any = {
      chat_id: chatId,
      photo: photoUrl,
      caption,
      parse_mode: 'HTML',
    };
    if (inlineKeyboard && inlineKeyboard.length > 0) {
      payload.reply_markup = { inline_keyboard: inlineKeyboard };
    }
    const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  }

  private async findLinkedUser(chatId: number | string) {
    return this.userModel
      .findOne({ 'profile.telegram_chat_id': String(chatId) })
      .select('username email role wallet_balance loyalty_points vip_info profile booster_info')
      .lean();
  }

  async handleUpdate(update: any): Promise<{ ok: boolean }> {
    const message = update?.message;
    if (!message || !message.chat?.id) {
      return { ok: true };
    }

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

    const parts = rawText.split(/\s+/);
    const command = parts[0].split('@')[0].toLowerCase();
    const arg = parts.slice(1).join(' ').trim();
    const firstName = message.from?.first_name ? ` ${escapeHtml(message.from.first_name)}` : '';

    switch (command) {
      case '/start': {
        const text =
          `<b>Chào mừng${firstName} đến với LEORANK GG!</b>\n\n` +
          `Nền tảng <b>Cày Rank • Duo • Coaching đa tựa game</b> hàng đầu Việt Nam.\n\n` +
          `<b>Các lệnh tương tác nhanh:</b>\n` +
          `• /link &lt;email hoặc username&gt; — Liên kết tài khoản website\n` +
          `• /profile — Xem hồ sơ, ảnh đại diện &amp; số dư ví\n` +
          `• /orders — Kiểm tra danh sách đơn hàng của bạn\n` +
          `• /transactions — Xem lịch sử giao dịch ví\n` +
          `• /boosters — Xem danh sách Booster đang sẵn sàng\n` +
          `• /services — Xem danh sách game &amp; đặt dịch vụ\n` +
          `• /deposit — Hướng dẫn nạp tiền VietQR 24/7\n` +
          `• /vip — Đặc quyền Hội viên VIP Pass\n` +
          `• /booster — Đăng ký trở thành Booster\n` +
          `• /help — Trung tâm hỗ trợ (${SUPPORT_HANDLE})`;

        await this.sendMessage(token, chatId, text, [
          [
            { text: 'Mở LEORANK GG', url: SITE_URL },
            { text: 'Xem Dịch Vụ', url: `${SITE_URL}/services` },
          ],
          [
            { text: 'Nạp Tiền VietQR', url: `${SITE_URL}/wallet` },
            { text: 'Liên Hệ Hỗ Trợ', url: 'https://t.me/leorankgg_vn' },
          ],
        ]);
        break;
      }

      case '/link': {
        if (chatType !== 'private') {
          await this.sendMessage(
            token,
            chatId,
            'Vui lòng nhắn riêng với <b>@leorankgg_bot</b> để liên kết tài khoản an toàn nhé!',
          );
          break;
        }
        if (!arg) {
          await this.sendMessage(
            token,
            chatId,
            `Để liên kết tài khoản LEORANK GG (xác thực chủ sở hữu qua Email), hãy gõ:\n<code>/link email_hoac_username_cua_ban</code>\n\nVí dụ: <code>/link vixir22225</code>`,
          );
          break;
        }

        const user = await this.userModel.findOne({
          $or: [
            { email: new RegExp(`^${arg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
            { username: new RegExp(`^${arg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
          ],
        });

        if (!user) {
          await this.sendMessage(
            token,
            chatId,
            `Không tìm thấy tài khoản <b>${escapeHtml(arg)}</b> trên LEORANK GG. Hãy kiểm tra lại email/username hoặc đăng ký mới tại ${SITE_URL}/register.`,
            [[{ text: 'Đăng Ký Tài Khoản', url: `${SITE_URL}/register` }]],
          );
          break;
        }

        const otp = String(Math.floor(100000 + Math.random() * 900000));
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

        await this.userModel.updateOne(
          { _id: user._id },
          {
            $set: {
              'profile.telegram_link_otp': otp,
              'profile.telegram_link_otp_expires': expiresAt,
              'profile.telegram_pending_chat_id': String(chatId),
            },
          },
        );

        await this.mailService.sendEmail(
          user.email,
          '[LEORANK GG] Mã xác thực liên kết Telegram Bot',
          `
            <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#0b0e17;color:#f4f4f5;border-radius:16px;">
              <h2 style="color:#22d3ee;margin-top:0;">Xác thực liên kết Telegram Bot</h2>
              <p>Xin chào <b>${escapeHtml(user.username)}</b>,</p>
              <p>Có yêu cầu liên kết tài khoản LEORANK GG của bạn với <b>@leorankgg_bot</b> trên Telegram. Mã xác thực (hết hạn sau 10 phút) của bạn là:</p>
              <div style="font-size:32px;font-weight:900;letter-spacing:6px;color:#34d399;padding:16px;text-align:center;background:#111827;border-radius:12px;margin:16px 0;">
                ${otp}
              </div>
              <p style="font-size:13px;color:#a1a1aa;">Quay lại Telegram và gõ: <b>/verify ${otp}</b> để hoàn tất. Nếu không phải bạn thực hiện, vui lòng bỏ qua email này.</p>
            </div>
          `,
        );

        await this.sendMessage(
          token,
          chatId,
          `🔐 Để bảo mật (tránh người khác xem trộm tài khoản của bạn), hệ thống đã gửi <b>mã xác thực 6 số</b> tới email <b>${maskEmail(user.email)}</b>.\n\nHãy kiểm tra hộp thư và gõ:\n<code>/verify MÃ_6_SỐ</code>\n\n(Mã có hiệu lực trong 10 phút.)`,
        );
        break;
      }

      case '/verify': {
        if (chatType !== 'private') {
          await this.sendMessage(token, chatId, 'Vui lòng nhắn riêng với bot để xác thực OTP.');
          break;
        }
        if (!arg || !/^\d{6}$/.test(arg)) {
          await this.sendMessage(
            token,
            chatId,
            'Vui lòng nhập đúng mã OTP 6 chữ số đã gửi về email của bạn.\nVí dụ: <code>/verify 123456</code>',
          );
          break;
        }

        const matchedUser = await this.userModel.findOne({
          'profile.telegram_pending_chat_id': String(chatId),
          'profile.telegram_link_otp': arg,
          'profile.telegram_link_otp_expires': { $gt: new Date() },
        });

        if (!matchedUser) {
          await this.sendMessage(
            token,
            chatId,
            'Mã xác thực không đúng hoặc đã hết hạn. Vui lòng gõ lại <code>/link email_hoac_username</code> để nhận mã mới.',
          );
          break;
        }

        // Gỡ liên kết chatId này khỏi tài khoản cũ (nếu có) để mỗi Telegram chỉ gắn 1 tài khoản duy nhất
        await this.userModel.updateMany(
          { 'profile.telegram_chat_id': String(chatId), _id: { $ne: matchedUser._id } },
          { $unset: { 'profile.telegram_chat_id': '' } },
        );

        await this.userModel.updateOne(
          { _id: matchedUser._id },
          {
            $set: { 'profile.telegram_chat_id': String(chatId) },
            $unset: {
              'profile.telegram_link_otp': '',
              'profile.telegram_link_otp_expires': '',
              'profile.telegram_pending_chat_id': '',
            },
          },
        );

        await this.sendMessage(
          token,
          chatId,
          `✅ Xác thực thành công! Tài khoản <b>${escapeHtml(matchedUser.username)}</b> đã được liên kết bảo mật với Telegram của bạn.\n\nBây giờ bạn có thể dùng /profile, /orders và /transactions ngay tại đây!`,
        );
        break;
      }

      case '/profile': {
        if (chatType !== 'private') {
          await this.sendMessage(token, chatId, 'Vui lòng nhắn riêng với bot để xem thông tin cá nhân.');
          break;
        }
        const user = await this.findLinkedUser(chatId);
        if (!user) {
          await this.sendMessage(
            token,
            chatId,
            `Bạn chưa liên kết tài khoản LEORANK GG.\nHãy gõ: <code>/link email_hoac_username</code> để liên kết ngay!`,
          );
          break;
        }

        const vipLabel = user.vip_info?.is_vip
          ? `${user.vip_info.package_type || 'VIP'} (Giảm ${user.vip_info.discount_percent || 10}%)`
          : 'Thành viên thường';

        const caption =
          `<b>HỒ SƠ TÀI KHOẢN LEORANK GG</b>\n\n` +
          `• <b>Username:</b> ${escapeHtml(user.username)}\n` +
          `• <b>Email:</b> ${escapeHtml(user.email)}\n` +
          `• <b>Vai trò:</b> ${escapeHtml(user.role)}\n` +
          `• <b>Hội viên:</b> ${escapeHtml(vipLabel)}\n` +
          `• <b>Số dư ví:</b> <b>${formatVnd(user.wallet_balance)}</b>\n` +
          `• <b>Điểm LeoPoint:</b> ${Number(user.loyalty_points || 0).toLocaleString('vi-VN')} điểm`;

        const buttons = [
          [
            { text: 'Mở Trang Cá Nhân', url: `${SITE_URL}/profile` },
            { text: 'Nạp Tiền Ngay', url: `${SITE_URL}/wallet` },
          ],
        ];

        const rawAvatar = user.profile?.avatar || '/default-avatar.png';
        const avatarUrl = rawAvatar.startsWith('http')
          ? rawAvatar
          : `${SITE_URL}${rawAvatar.startsWith('/') ? '' : '/'}${rawAvatar}`;

        const sentPhoto = await this.sendPhoto(token, chatId, avatarUrl, caption, buttons);
        if (!sentPhoto) {
          await this.sendMessage(token, chatId, caption, buttons);
        }
        break;
      }

      case '/orders': {
        if (chatType !== 'private') {
          await this.sendMessage(token, chatId, 'Vui lòng nhắn riêng với bot để xem đơn hàng của bạn.');
          break;
        }
        const user = await this.findLinkedUser(chatId);
        if (!user) {
          await this.sendMessage(
            token,
            chatId,
            `Bạn chưa liên kết tài khoản. Gõ <code>/link email_hoac_username</code> trước nhé!`,
          );
          break;
        }

        const orders = await this.orderModel
          .find({ customerId: new Types.ObjectId(String(user._id)) })
          .sort({ createdAt: -1 })
          .limit(5)
          .select('orderCode serviceType gameCode status pricing.total_amount createdAt')
          .lean();

        if (orders.length === 0) {
          await this.sendMessage(
            token,
            chatId,
            `Bạn chưa có đơn hàng nào trên LEORANK GG. Xem ngay bảng giá dịch vụ bên dưới nhé!`,
            [[{ text: 'Đặt Dịch Vụ Ngay', url: `${SITE_URL}/services` }]],
          );
          break;
        }

        const lines = orders.map((o: any, idx: number) => {
          const code = o.orderCode || String(o._id).slice(-6).toUpperCase();
          const game = o.gameCode || 'LOL';
          const price = formatVnd(o.pricing?.total_amount);
          return `${idx + 1}. <b>#${escapeHtml(code)}</b> [${escapeHtml(game)}] — ${escapeHtml(o.serviceType)} • <b>${price}</b> (${escapeHtml(o.status)})`;
        });

        await this.sendMessage(
          token,
          chatId,
          `<b>5 ĐƠN HÀNG GẦN NHẤT CỦA ${escapeHtml(user.username)}</b>\n\n${lines.join('\n')}`,
          [[{ text: 'Xem Tất Cả Đơn Hàng', url: `${SITE_URL}/orders` }]],
        );
        break;
      }

      case '/transactions': {
        if (chatType !== 'private') {
          await this.sendMessage(token, chatId, 'Vui lòng nhắn riêng với bot để xem lịch sử giao dịch.');
          break;
        }
        const user = await this.findLinkedUser(chatId);
        if (!user) {
          await this.sendMessage(
            token,
            chatId,
            `Bạn chưa liên kết tài khoản. Gõ <code>/link email_hoac_username</code> trước nhé!`,
          );
          break;
        }

        const txs = await this.transactionModel
          .find({ userId: new Types.ObjectId(String(user._id)) })
          .sort({ createdAt: -1 })
          .limit(5)
          .select('type amount status description createdAt')
          .lean();

        if (txs.length === 0) {
          await this.sendMessage(
            token,
            chatId,
            `Bạn chưa có giao dịch ví nào. Số dư hiện tại: <b>${formatVnd(user.wallet_balance)}</b>.`,
            [[{ text: 'Nạp Tiền Vào Ví', url: `${SITE_URL}/wallet` }]],
          );
          break;
        }

        const lines = txs.map((t: any, idx: number) => {
          const dateStr = t.createdAt ? new Date(t.createdAt).toLocaleDateString('vi-VN') : '';
          return `${idx + 1}. <b>${escapeHtml(t.type)}</b>: ${formatVnd(t.amount)} (${escapeHtml(t.status)}) — ${dateStr}`;
        });

        await this.sendMessage(
          token,
          chatId,
          `<b>5 GIAO DỊCH GẦN NHẤT</b>\nSố dư hiện tại: <b>${formatVnd(user.wallet_balance)}</b>\n\n${lines.join('\n')}`,
          [[{ text: 'Mở Lịch Sử Ví', url: `${SITE_URL}/wallet` }]],
        );
        break;
      }

      case '/boosters': {
        const boosters = await this.userModel
          .find({ role: UserRole.BOOSTER, isBanned: { $ne: true } })
          .sort({ 'booster_info.isReady': -1, 'booster_info.rating': -1 })
          .limit(6)
          .select('username booster_info.isReady booster_info.rating booster_info.highestRank booster_info.main_games')
          .lean();

        if (boosters.length === 0) {
          await this.sendMessage(
            token,
            chatId,
            `Xem danh sách Booster mới nhất tại: ${SITE_URL}/boosters`,
            [[{ text: 'Xem Danh Sách Booster', url: `${SITE_URL}/boosters` }]],
          );
          break;
        }

        const lines = boosters.map((b: any, idx: number) => {
          const status = b.booster_info?.isReady ? 'Sẵn sàng' : 'Tạm nghỉ';
          const rank = b.booster_info?.highestRank || 'Pro Booster';
          const rating = Number(b.booster_info?.rating || 5).toFixed(1);
          return `${idx + 1}. <b>${escapeHtml(b.username)}</b> — ${escapeHtml(rank)} • ${rating}/5 (${status})`;
        });

        const boosterButtons = boosters.slice(0, 4).map((b: any) => ({
          text: `Xem ${b.username}`,
          url: `${SITE_URL}/b/${encodeURIComponent(b.username)}`,
        }));

        await this.sendMessage(
          token,
          chatId,
          `<b>TOP BOOSTER NỔI BẬT TẠI LEORANK GG</b>\n\n${lines.join('\n')}`,
          [
            boosterButtons.slice(0, 2),
            ...(boosterButtons.length > 2 ? [boosterButtons.slice(2, 4)] : []),
            [{ text: 'Xem Toàn Bộ Booster', url: `${SITE_URL}/boosters` }],
          ],
        );
        break;
      }

      case '/services': {
        const text =
          `<b>DANH SÁCH TỰA GAME &amp; DỊCH VỤ LEORANK GG</b>\n\n` +
          `• <b>Liên Minh Huyền Thoại (LMHT):</b> Cày Rank, Điểm LP, Số Trận Thắng, Coaching\n` +
          `• <b>Valorant:</b> Cày Rank Iron → Radiant, Cày Điểm RR, Số Trận Thắng, Coaching\n` +
          `• <b>Liên Quân Mobile (AOV):</b> Cày Rank, Theo Số Sao, Trận Thắng\n` +
          `• <b>Đấu Trường Chân Lý (TFT) • Tốc Chiến • CS2</b>\n\n` +
          `Bảo chứng tài chính 100% qua hệ thống Escrow thông minh.`;

        await this.sendMessage(token, chatId, text, [
          [
            { text: 'Liên Minh (LMHT)', url: `${SITE_URL}/services/lol` },
            { text: 'Valorant', url: `${SITE_URL}/services/valorant` },
          ],
          [
            { text: 'Liên Quân Mobile', url: `${SITE_URL}/services/aov` },
            { text: 'ĐTCL / TFT', url: `${SITE_URL}/services/tft` },
          ],
          [{ text: 'Xem Tất Cả Dịch Vụ', url: `${SITE_URL}/services` }],
        ]);
        break;
      }

      case '/deposit': {
        const text =
          `<b>NẠP TIỀN TỰ ĐỘNG 24/7 (VIETQR)</b>\n\n` +
          `1. Mở mục <b>Ví của tôi</b> trên LEORANK GG.\n` +
          `2. Nhập số tiền cần nạp để nhận mã VietQR.\n` +
          `3. Quét mã chuyển khoản — tiền tự động cộng ví sau <b>5 – 15 giây</b>.\n\n` +
          `Nhân viên Hỗ trợ: <b>${SUPPORT_HANDLE}</b>`;

        await this.sendMessage(token, chatId, text, [
          [{ text: 'Mở Ví & Nạp Tiền Ngay', url: `${SITE_URL}/wallet` }],
        ]);
        break;
      }

      case '/booster': {
        const text =
          `<b>TUYỂN DỤNG BOOSTER ĐỐI TÁC LEORANK GG</b>\n\n` +
          `• Tự thiết lập bảng giá &amp; lịch làm việc 24/7.\n` +
          `• Hỗ trợ đa tựa game: LMHT, Valorant, Liên Quân, TFT, Tốc Chiến, CS2.\n` +
          `• Thanh toán minh bạch, rút tiền nhanh về ngân hàng.`;

        await this.sendMessage(token, chatId, text, [
          [{ text: 'Đăng Ký Trở Thành Booster', url: `${SITE_URL}/boosters/apply` }],
        ]);
        break;
      }

      case '/vip': {
        const text =
          `<b>ĐẶC QUYỀN HỘI VIÊN LEORANK VIP PASS</b>\n\n` +
          `• Giảm giá tự động cho mọi đơn hàng trên toàn hệ thống.\n` +
          `• Ưu tiên ghép Booster hạng cao siêu tốc &amp; hỗ trợ 1-1.`;

        await this.sendMessage(token, chatId, text, [
          [{ text: 'Xem Gói Hội Viên VIP', url: `${SITE_URL}/vip` }],
        ]);
        break;
      }

      case '/website': {
        await this.sendMessage(
          token,
          chatId,
          `<b>Trang chủ chính thức LEORANK GG:</b>\n${SITE_URL}`,
          [[{ text: 'Mở Website LEORANK GG', url: SITE_URL }]],
        );
        break;
      }

      case '/help':
      default: {
        await this.sendMessage(
          token,
          chatId,
          `<b>TRUNG TÂM HỖ TRỢ LEORANK GG</b>\n\n` +
            `• <b>Nhân viên Hỗ trợ trực tiếp:</b> ${SUPPORT_HANDLE}\n` +
            `• <b>Website:</b> ${SITE_URL}\n\n` +
            `Gõ /start để xem toàn bộ danh sách lệnh tra cứu tài khoản, đơn hàng &amp; dịch vụ.`,
          [
            [
              { text: 'Nhắn Nhân Viên Hỗ Trợ', url: 'https://t.me/leorankgg_vn' },
              { text: 'Mở LEORANK GG', url: SITE_URL },
            ],
          ],
        );
        break;
      }
    }

    return { ok: true };
  }
}
