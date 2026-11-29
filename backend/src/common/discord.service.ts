import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class DiscordService {
  private readonly logger = new Logger(DiscordService.name);

  private getWebhookUrl(channel?: 'DEFAULT' | 'BOOSTERS' | 'ORDERS' | 'DISPUTES'): string | undefined {
    if (channel === 'BOOSTERS') {
      return (process.env.DISCORD_WEBHOOK_BOOSTERS || process.env.DISCORD_WEBHOOK_URL)?.trim();
    }
    if (channel === 'ORDERS') {
      return (process.env.DISCORD_WEBHOOK_ORDERS || process.env.DISCORD_WEBHOOK_URL)?.trim();
    }
    if (channel === 'DISPUTES') {
      return (process.env.DISCORD_WEBHOOK_DISPUTES || process.env.DISCORD_WEBHOOK_URL)?.trim();
    }
    return process.env.DISCORD_WEBHOOK_URL?.trim();
  }

  /**
   * Gửi Embed tùy biến tới Discord Webhook (An toàn 100%, không bao giờ throw lỗi làm gãy luồng chính)
   * Hỗ trợ định tuyến theo từng Kênh riêng biệt (BOOSTERS, ORDERS, DISPUTES, DEFAULT)
   */
  async sendEmbed(
    embed: Record<string, any>,
    channel: 'DEFAULT' | 'BOOSTERS' | 'ORDERS' | 'DISPUTES' = 'DEFAULT',
  ): Promise<boolean> {
    const webhookUrl = this.getWebhookUrl(channel);
    if (!webhookUrl) return false;

    const payload = {
      username: 'LeoRank Bot',
      avatar_url: 'https://www.leorank.site/og-image.png',
      embeds: [
        {
          ...embed,
          footer: { text: 'LeoRank Alert System • Escrow Automation', ...(embed.footer || {}) },
          timestamp: embed.timestamp || new Date().toISOString(),
        },
      ],
    };

    try {
      await axios.post(webhookUrl, payload, { timeout: 5000 });
      return true;
    } catch (err: any) {
      this.logger.warn(`Failed to send Discord alert to channel [${channel}]: ${err.message}`);
      return false;
    }
  }

  /**
   * 1. Thông báo nạp tiền SePay thành công
   */
  async notifyDepositSuccess(data: {
    username: string;
    amount: number;
    transactionCode: string;
    newBalance?: number;
    bankName?: string;
  }) {
    return this.sendEmbed({
      title: '💰 KHÁCH NẠP TIỀN THÀNH CÔNG (SEPAY)',
      color: 0x10b981, // Emerald Green
      fields: [
        { name: '👤 Khách hàng', value: `**${data.username}**`, inline: true },
        { name: '💵 Số tiền nạp', value: `\`+${data.amount.toLocaleString('vi-VN')} đ\``, inline: true },
        { name: '💳 Ngân hàng', value: data.bankName || 'MB Bank', inline: true },
        { name: '🔖 Mã giao dịch', value: `\`${data.transactionCode}\``, inline: true },
        {
          name: '💼 Số dư ví mới',
          value: data.newBalance !== undefined ? `\`${data.newBalance.toLocaleString('vi-VN')} đ\`` : 'Đã cộng ví',
          inline: true,
        },
      ],
    });
  }

  /**
   * 2. Thông báo đơn hàng mới được tạo (Đã cọc Escrow)
   */
  async notifyNewOrder(data: {
    orderCode: string;
    customerName: string;
    boosterName?: string;
    game: string;
    serviceName: string;
    totalAmount: number;
    depositAmount: number;
  }) {
    return this.sendEmbed({
      title: '🎮 ĐƠN HÀNG MỚI ĐÃ ĐẶT CỌC (ESCROW HOLD)',
      color: 0x06b6d4, // Cyan
      fields: [
        { name: '📦 Mã đơn', value: `**#${data.orderCode}**`, inline: true },
        { name: '👤 Khách hàng', value: data.customerName, inline: true },
        { name: '⚡ Booster nhận cày', value: data.boosterName ? `**${data.boosterName}**` : '🔍 Chờ nhận đơn', inline: true },
        { name: '🎯 Tựa game', value: data.game, inline: true },
        { name: '⚔️ Gói dịch vụ', value: data.serviceName, inline: true },
        { name: '💰 Tổng giá trị', value: `\`${data.totalAmount.toLocaleString('vi-VN')} đ\``, inline: true },
        { name: '🛡️ Cọc Escrow (40%)', value: `\`${data.depositAmount.toLocaleString('vi-VN')} đ\``, inline: true },
      ],
    });
  }

  /**
   * 3. Thông báo Booster báo lệch Rank
   */
  async notifyRankMismatch(data: {
    orderCode: string;
    boosterName: string;
    customerName: string;
    declaredRank: string;
    verifiedRank: string;
    depositTopUpNeeded: number;
    proofImagesCount?: number;
  }) {
    return this.sendEmbed({
      title: '⚠️ BÁO CÁO LỆCH RANK (CẦN KHÁCH / ADMIN XỬ LÝ)',
      color: 0xf59e0b, // Amber
      fields: [
        { name: '📦 Mã đơn', value: `**#${data.orderCode}**`, inline: true },
        { name: '👤 Khách hàng', value: data.customerName, inline: true },
        { name: '🛡️ Booster phát hiện', value: data.boosterName, inline: true },
        { name: '📋 Rank khách khai ban đầu', value: data.declaredRank, inline: true },
        { name: '🔍 Rank thực tế Booster check', value: `**${data.verifiedRank}**`, inline: true },
        {
          name: '💵 Khoản bù cọc yêu cầu',
          value: data.depositTopUpNeeded > 0 ? `\`+${data.depositTopUpNeeded.toLocaleString('vi-VN')} đ\`` : '0 đ (Chưa vượt cọc)',
          inline: true,
        },
      ],
    });
  }

  /**
   * 4. Thông báo khiếu nại phát sinh
   */
  async notifyDispute(data: {
    orderCode: string;
    openedBy: string;
    reason: string;
    orderAmount?: number;
  }) {
    return this.sendEmbed({
      title: '🚨 KHIẾU NẠI ĐƠN HÀNG (DISPUTE ALERT)',
      color: 0xef4444, // Red
      fields: [
        { name: '📦 Mã đơn', value: `**#${data.orderCode}**`, inline: true },
        { name: '👤 Người mở khiếu nại', value: data.openedBy, inline: true },
        { name: '📝 Lý do', value: data.reason },
      ],
    });
  }

  /**
   * 5. Thông báo yêu cầu rút tiền mới
   */
  async notifyWithdrawalRequest(data: {
    username: string;
    amount: number;
    bankName: string;
    accountNumber: string;
    accountHolder: string;
  }) {
    return this.sendEmbed({
      title: '💸 YÊU CẦU RÚT TIỀN MỚI CỦA BOOSTER / KHÁCH',
      color: 0x8b5cf6, // Purple
      fields: [
        { name: '👤 Tài khoản', value: data.username, inline: true },
        { name: '💵 Số tiền rút', value: `\`${data.amount.toLocaleString('vi-VN')} đ\``, inline: true },
        {
          name: '🏦 Thông tin nhận',
          value: `${data.bankName} - \`${data.accountNumber}\` (${data.accountHolder})`,
        },
      ],
    });
  }

  /**
   * 6. Thông báo Hồ sơ Booster nộp phí 50.000 đ thành công (Chờ Admin duyệt khẩn cấp)
   */
  async notifyBoosterApplicationPaid(data: {
    username: string;
    fullName?: string;
    amount: number;
    transactionCode: string;
    game?: string;
    highestRank?: string;
    currentRank?: string;
    opggLink?: string;
    adminUrl?: string;
  }) {
    const adminUrl = data.adminUrl || 'https://www.leorank.site/admin/boosters';
    return this.sendEmbed(
      {
        title: '🛡️ [HỒ SƠ BOOSTER MỚI] ĐÃ NỘP PHÍ KÍCH HOẠT - CẦN DUYỆT!',
        color: 0xf59e0b, // Amber Gold
        description: `Một ứng viên vừa hoàn tất nộp phí kích hoạt qua SePay. Vui lòng kiểm tra hồ sơ và phê duyệt để cấp quyền nhận đơn cho Booster.\n\n👉 **[BẤM VÀO ĐÂY ĐỂ DUYỆT NGAY TRÊN DASHBOARD](${adminUrl})**`,
        fields: [
          { name: '👤 Ứng viên', value: `**${data.fullName || data.username}** (\`@${data.username}\`)`, inline: true },
          { name: '💵 Phí kích hoạt', value: `\`${data.amount.toLocaleString('vi-VN')} đ\``, inline: true },
          { name: '🔖 Mã GD SePay', value: `\`#${data.transactionCode}\``, inline: true },
          { name: '🎯 Tựa game', value: data.game || 'Liên Minh Huyền Thoại', inline: true },
          { name: '🏆 Mức Rank', value: `${data.currentRank || 'Cao Thủ'} (Peak: ${data.highestRank || 'Thách Đấu'})`, inline: true },
          { name: '⚡ Trạng thái', value: '⏳ **CHỜ ADMIN PHÊ DUYỆT**', inline: true },
          ...(data.opggLink && data.opggLink !== 'Pending' ? [{ name: '🔍 Check OP.GG', value: data.opggLink, inline: false }] : []),
        ],
      },
      'BOOSTERS',
    );
  }
}
