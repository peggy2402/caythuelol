import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import axios from 'axios';
import { WebhooksService, SePayWebhookData } from '../webhooks/webhooks.service';
import { NotificationsService } from '../notifications/notifications.service';
import { MailService } from '../../common/mail.service';
import { DiscordService } from '../../common/discord.service';
import { FinanceV2Service } from '../finance-v2/finance-v2.service';

import { IUser } from '../../database/schemas/User';
import { IOrder, OrderStatus } from '../../database/schemas/Order';
import { ISystemSetting } from '../../database/schemas/SystemSetting';
import { IVerificationCode } from '../../database/schemas/VerificationCode';
import { INotification } from '../../database/schemas/Notification';
import { IWebhookLog } from '../../database/schemas/WebhookLog';
import { IAuditLog } from '../../database/schemas/AuditLog';
import { IBoosterApplication } from '../../database/schemas/BoosterApplication';
import { IBlog } from '../../database/schemas/Blog';
import { IOrderPayment, OrderPaymentStatus } from '../../database/schemas/OrderPayment';
import {
  IContractorEarning,
  ContractorEarningStatus,
} from '../../database/schemas/ContractorEarning';
import {
  ITransaction,
  TransactionType,
  TransactionStatus,
} from '../../database/schemas/Transaction';

@Injectable()
export class CronService {
  private readonly logger = new Logger(CronService.name);

  constructor(
    @InjectModel('User') private userModel: Model<IUser>,
    @InjectModel('Order') private orderModel: Model<IOrder>,
    @InjectModel('Transaction') private transactionModel: Model<ITransaction>,
    @InjectModel('SystemSetting') private settingModel: Model<ISystemSetting>,
    @InjectModel('VerificationCode') private verificationCodeModel: Model<IVerificationCode>,
    @InjectModel('Notification') private notificationModel: Model<INotification>,
    @InjectModel('WebhookLog') private webhookLogModel: Model<IWebhookLog>,
    @InjectModel('AuditLog') private auditLogModel: Model<IAuditLog>,
    @InjectModel('BoosterApplication') private boosterAppModel: Model<IBoosterApplication>,
    @InjectModel('ContractorEarning') private contractorEarningModel: Model<IContractorEarning>,
    @InjectModel('Blog') private blogModel: Model<IBlog>,
    @InjectModel('OrderPayment') private orderPaymentModel: Model<IOrderPayment>,
    private readonly webhooksService: WebhooksService,
    private readonly notificationsService: NotificationsService,
    private readonly mailService: MailService,
    private readonly discordService: DiscordService,
    private readonly financeV2Service: FinanceV2Service,
  ) {}

  // 1. Quét nợ và tự động khóa tài khoản mỗi ngày lúc nửa đêm
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handleDebtCollection() {
    this.logger.log('🕛 [Cron] Running debt collection check...');
    const now = new Date();

    // Tìm các tài khoản âm ví
    const indebtedUsers = await this.userModel.find({
      'debt_info.is_in_debt': true,
      wallet_balance: { $lt: 0 },
    });

    for (const user of indebtedUsers) {
      if (user.debt_info?.ban_deadline && now > user.debt_info.ban_deadline) {
        user.isBanned = true;
        this.logger.warn(`🚫 [Cron] Auto-banning user ${user.username} due to expired debt deadline.`);
      } else {
        user.debt_info!.reminder_count = (user.debt_info!.reminder_count || 0) + 1;
        user.debt_info!.last_reminded_at = now;
      }
      await user.save();
    }
  }

  // 1b. Tự động hủy đơn PENDING_PAYMENT quá hạn 60 phút (chưa thanh toán, tuyệt đối không hoàn tiền vào ví)
  @Cron('*/15 * * * *')
  async handleExpireUnpaidPendingOrders() {
    const now = new Date();
    const sixtyMinutesAgo = new Date(Date.now() - 60 * 60 * 1000);

    try {
      await this.orderPaymentModel.updateMany(
        {
          status: OrderPaymentStatus.PENDING,
          expiresAt: { $lt: now },
        },
        { $set: { status: OrderPaymentStatus.EXPIRED } },
      );

      const expiredOrders = await this.orderModel
        .find({
          status: OrderStatus.PENDING_PAYMENT,
          createdAt: { $lt: sixtyMinutesAgo },
          'payment.deposit_paid': { $ne: true },
          'payment.final_paid': { $ne: true },
        })
        .select('_id orderCode')
        .limit(100)
        .lean();

      if (expiredOrders.length === 0) return;

      const orderIds = expiredOrders.map((o) => o._id);
      const paidOrderIds = await this.orderPaymentModel.distinct('orderId', {
        orderId: { $in: orderIds },
        status: OrderPaymentStatus.PAID,
      });
      const paidSet = new Set(paidOrderIds.map((id) => String(id)));

      const cancelableIds = orderIds.filter((id) => !paidSet.has(String(id)));
      if (cancelableIds.length === 0) return;

      await this.orderModel.updateMany(
        {
          _id: { $in: cancelableIds },
          status: OrderStatus.PENDING_PAYMENT,
        },
        {
          $set: {
            status: OrderStatus.CANCELLED,
            cancel_reason: 'Hệ thống tự động hủy do quá hạn thanh toán 60 phút',
          },
          $push: {
            timeline: {
              status: OrderStatus.CANCELLED,
              timestamp: now,
              note: 'Hệ thống tự động hủy do quá hạn thanh toán 60 phút (chưa phát sinh giao dịch chuyển khoản)',
            },
          },
        },
      );

      this.logger.log(
        `🧹 [Cron] Đã tự động hủy ${cancelableIds.length} đơn PENDING_PAYMENT quá hạn 60 phút.`,
      );
    } catch (err: any) {
      this.logger.error('❌ [Cron] Lỗi khi tự động hủy đơn PENDING_PAYMENT:', err?.message);
    }
  }

  // 2. Tự động hủy đơn hàng quá 3 ngày không có Booster nhận
  @Cron(CronExpression.EVERY_6_HOURS)
  async handleExpireOrders() {
    this.logger.log('⏳ [Cron] Checking for expired unclaimed orders (> 3 days)...');
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);

    const isV2 = await this.financeV2Service.isV2Enabled();

    const expiredOrders = await this.orderModel.find({
      status: OrderStatus.PAID,
      boosterId: { $in: [null, undefined] },
      createdAt: { $lt: threeDaysAgo },
    });

    for (const order of expiredOrders) {
      order.status = OrderStatus.CANCELLED;
      if (!order.timeline) order.timeline = [];
      order.timeline.push({
        status: OrderStatus.CANCELLED,
        timestamp: new Date(),
        actor: order.customerId,
        note: isV2
          ? 'Hệ thống tự động hủy đơn sau 3 ngày không có Booster nhận và tạo yêu cầu hoàn tiền về TK gốc'
          : 'Hệ thống tự động hủy đơn sau 3 ngày không có Booster nhận và hoàn tiền cho khách',
      });
      await order.save();

      // Refund customer
      const customer = await this.userModel.findById(order.customerId);
      const refundAmount = Math.round(Number(order.pricing?.deposit_amount || order.pricing?.total_amount || 0));

      if (customer && refundAmount > 0) {
        if (isV2) {
          const bankInfo = (customer as any).profile?.bank_info;
          await this.financeV2Service
            .createRefundRequest({
              orderId: order._id.toString(),
              customerId: customer._id.toString(),
              refundAmount,
              reason: `Hoàn tiền tự động 100% đơn #${order.orderCode || order._id.toString().slice(-6)} do quá 3 ngày chưa có Booster nhận`,
              customerBankInfo: {
                bankName: bankInfo?.bankName || 'Chờ khách cung cấp',
                accountNumber: bankInfo?.accountNumber || 'Chờ khách cung cấp',
                accountHolder: bankInfo?.accountHolder || customer.username || 'Chờ khách cung cấp',
              },
            })
            .catch((e) =>
              this.logger.warn(
                `⚠️ [Cron] Không thể tạo RefundTransaction V2 cho đơn #${order.orderCode || order._id}: ${e?.message}`,
              ),
            );
        } else {
          customer.wallet_balance += refundAmount;
          await customer.save();

          await this.transactionModel.create({
            userId: customer._id,
            orderId: order._id,
            type: TransactionType.REFUND,
            amount: refundAmount,
            balanceAfter: customer.wallet_balance,
            status: TransactionStatus.SUCCESS,
            description: `Hoàn tiền tự động cho đơn hàng quá hạn #${order.orderCode || order._id.toString().slice(-6)}`,
          });
        }
      }

      this.logger.log(`✅ [Cron] Expired & refunded (${isV2 ? 'Model B' : 'V1'}) order #${order.orderCode || order._id}`);
    }
  }

  // 3. Gửi email nhắc nhở đơn Coaching sắp diễn ra trong 1 giờ tới
  @Cron(CronExpression.EVERY_30_MINUTES)
  async handleCoachingReminders() {
    this.logger.log('🔔 [Cron] Checking for upcoming coaching sessions...');
    const now = new Date();
    const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);

    const upcomingOrders = await this.orderModel.find({
      service_type: 'COACHING',
      status: OrderStatus.IN_PROGRESS,
      createdAt: { $lte: oneHourLater },
    });

    this.logger.log(`🔔 [Cron] Scanned ${upcomingOrders.length} coaching sessions.`);
    return { success: true, processed: upcomingOrders.length };
  }

  // 4. Tự động chuyển giao đơn chỉ định quá hạn nhận việc về Sàn việc làm công khai
  @Cron(CronExpression.EVERY_MINUTE)
  async handleHandoverTimeoutOrders() {
    try {
      // 1. Lấy cấu hình thời gian chuyển giao từ SystemSetting (Mặc định: 15 phút)
      const setting = await this.settingModel.findOne({ key: 'HANDOVER_TIMEOUT_MINUTES' }).lean();
      const timeoutMinutes = setting?.value ? Number(setting.value) : 15;
      const timeoutMs = timeoutMinutes * 60 * 1000;
      const deadline = new Date(Date.now() - timeoutMs);

      // 2. Tìm các đơn PAID có boosterId (đơn chỉ định) chưa nhận (vẫn là PAID), tạo trước deadline
      const timeoutOrders = await this.orderModel.find({
        status: OrderStatus.PAID,
        boosterId: { $ne: null },
        createdAt: { $lt: deadline },
      });

      if (!timeoutOrders || timeoutOrders.length === 0) return;

      this.logger.log(`⏳ [Cron] Tìm thấy ${timeoutOrders.length} đơn chỉ định quá hạn ${timeoutMinutes} phút không nhận. Đang chuyển giao...`);

      for (const order of timeoutOrders) {
        const oldBoosterId = order.boosterId;

        // Cập nhật: $unset boosterId, ghi timeline
        await this.orderModel.findByIdAndUpdate(order._id, {
          $unset: { boosterId: 1 },
          $set: { status: OrderStatus.PAID },
          $push: {
            timeline: {
              status: OrderStatus.PAID,
              timestamp: new Date(),
              note: `Hết thời gian chờ (${timeoutMinutes} phút). Hệ thống tự động chuyển giao đơn hàng về Sàn việc làm công khai để các Booster khác tiếp nhận.`,
            },
          },
        });

        this.logger.log(`🔄 [Cron] Đã tự động chuyển giao đơn #${order.orderCode || order._id} (Booster cũ: ${oldBoosterId}) về Sàn công khai`);
      }
    } catch (err: any) {
      this.logger.error('❌ [Cron] Lỗi khi xử lý chuyển giao đơn quá hạn:', err.message);
    }
  }

  // 5. Job đối soát SePay dự phòng (chạy mỗi 30 giây): tự động kéo các giao dịch nạp tiền nếu webhook bị trễ
  @Cron(CronExpression.EVERY_30_SECONDS)
  async handleSepayReconciliation() {
    const accessToken = (process.env.SEPAY_ACCESS_TOKEN || process.env.SEPAY_API_KEY)?.trim();
    if (!accessToken) {
      return;
    }

    try {
      this.logger.log('🔄 [Cron Reconcile] Checking recent SePay transactions...');
      const response = await axios.get('https://my.sepay.vn/userapi/transactions/list?limit=20', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        timeout: 10000,
      });

      const transactions = response.data?.messages || response.data?.transactions || [];
      if (!Array.isArray(transactions) || transactions.length === 0) return;

      for (const item of transactions) {
        const transferType = item.transfer_type === 'in' || item.amount_in > 0 ? 'in' : 'out';
        const transferAmount = Number(item.amount_in || item.transfer_amount || item.transferAmount || 0);

        if (transferType === 'in' && transferAmount > 0) {
          const normalizedData: SePayWebhookData = {
            id: Number(item.id),
            gateway: item.gateway || 'Bank',
            transactionDate: item.transaction_date || item.transactionDate || new Date().toISOString(),
            accountNumber: item.account_number || item.accountNumber || '',
            subAccount: item.sub_account || item.subAccount || null,
            code: item.code || null,
            transferType: 'in',
            transferAmount,
            content: item.transaction_content || item.content || item.transferContent || '',
            referenceCode: item.reference_number || item.referenceCode || '',
            description: item.description || '',
          };

          await this.webhooksService.processDepositTransaction(normalizedData, {
            ip: '127.0.0.1 (Cron Reconcile)',
          });
        }
      }
    } catch (err: any) {
      this.logger.warn(`⚠️ [Cron Reconcile] Failed to reconcile with SePay API: ${err.message}`);
    }
  }

  // 6. Chu kỳ tối ưu hóa hệ thống & dọn dẹp Cache (23:59 Chủ Nhật hàng tuần - Giờ VN)
  @Cron('59 23 * * 0', { timeZone: 'Asia/Ho_Chi_Minh' })
  async handleWeeklySystemOptimization(force = false) {
    this.logger.log('🧹 [Cron] Bắt đầu chu kỳ tối ưu hóa hệ thống & dọn dẹp Cache...');
    const startTime = performance.now();
    const now = new Date();

    const results = {
      expiredCodesRemoved: 0,
      oldNotificationsRemoved: 0,
      oldWebhookLogsRemoved: 0,
      oldAuditLogsRemoved: 0,
      oldAiBlogsArchived: 0,
      estimatedMemoryFreedKb: 0,
      durationMs: 0,
      optimizedAt: now.toISOString(),
      triggeredBy: force ? 'MANUAL_TRIGGER' : 'SCHEDULED_CRON',
    };

    try {
      // 1. Dọn dẹp mã xác thực OTP đã hết hạn
      const codeResult = await this.verificationCodeModel.deleteMany({
        expiresAt: { $lt: now },
      });
      results.expiredCodesRemoved = codeResult.deletedCount || 0;

      // 2. Dọn dẹp thông báo đã đọc cũ hơn 30 ngày
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const notifResult = await this.notificationModel.deleteMany({
        isRead: true,
        createdAt: { $lt: thirtyDaysAgo },
      });
      results.oldNotificationsRemoved = notifResult.deletedCount || 0;

      // 3. Dọn dẹp Webhook logs cũ hơn 60 ngày
      const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
      const webhookResult = await this.webhookLogModel.deleteMany({
        createdAt: { $lt: sixtyDaysAgo },
      });
      results.oldWebhookLogsRemoved = webhookResult.deletedCount || 0;

      // 4. Dọn dẹp Audit logs cũ hơn 90 ngày
      const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
      const auditResult = await this.auditLogModel.deleteMany({
        createdAt: { $lt: ninetyDaysAgo },
      });
      results.oldAuditLogsRemoved = auditResult.deletedCount || 0;

      // 4b. Tự động ẩn (Unpublish) tin AI đã cũ > 90 ngày & ít lượt đọc (< 50 views) — giữ nguyên bài thủ công/Cẩm nang SEO
      const aiArchiveRes = await this.blogModel.updateMany(
        {
          isAiGenerated: true,
          isPublished: true,
          createdAt: { $lt: ninetyDaysAgo },
          $or: [{ views: { $lt: 50 } }, { views: { $exists: false } }],
        },
        { $set: { isPublished: false } },
      );
      results.oldAiBlogsArchived = aiArchiveRes.modifiedCount || 0;

      // 5. Tính toán dung lượng giải phóng ước tính (trung bình 1.5KB/record + 64KB cache buffer)
      const totalDeleted =
        results.expiredCodesRemoved +
        results.oldNotificationsRemoved +
        results.oldWebhookLogsRemoved +
        results.oldAuditLogsRemoved;
      results.estimatedMemoryFreedKb = Math.round(totalDeleted * 1.5 + 64);

      const endTime = performance.now();
      results.durationMs = Math.round(endTime - startTime);

      // 6. Ghi nhận thời gian và kết quả tối ưu vào SystemSetting
      await this.settingModel.findOneAndUpdate(
        { key: 'SYSTEM_OPTIMIZATION_LAST_RUN' },
        {
          key: 'SYSTEM_OPTIMIZATION_LAST_RUN',
          value: JSON.stringify(results),
          description: 'Kết quả lần tối ưu hóa hệ thống & dọn dẹp Cache gần nhất',
        },
        { upsert: true, new: true }
      );

      this.logger.log(
        `✨ [Cron] Tối ưu hóa hệ thống hoàn tất trong ${results.durationMs}ms: Đã dọn ${totalDeleted} bản ghi rác, giải phóng ~${results.estimatedMemoryFreedKb}KB bộ nhớ.`
      );

      return results;
    } catch (err: any) {
      this.logger.error('❌ [Cron] Lỗi khi tối ưu hóa hệ thống:', err.message);
      throw err;
    }
  }

  // Lấy trạng thái chu kỳ tối ưu hóa và thời điểm lần tới
  async getOptimizationStatus() {
    const now = new Date();
    // Chuyển sang giờ Việt Nam (UTC+7)
    const vnTime = new Date(now.getTime() + (7 * 60 + now.getTimezoneOffset()) * 60000);
    const dayOfWeek = vnTime.getDay(); // 0: Chủ Nhật, 1: Thứ Hai,... 6: Thứ Bảy

    let daysUntilSunday = (7 - dayOfWeek) % 7;
    const targetVn = new Date(vnTime);
    targetVn.setDate(vnTime.getDate() + daysUntilSunday);
    targetVn.setHours(23, 59, 0, 0);

    // Nếu hôm nay là Chủ Nhật và đã qua 23:59:00 -> tính Chủ Nhật tuần sau
    if (targetVn.getTime() <= vnTime.getTime()) {
      targetVn.setDate(targetVn.getDate() + 7);
    }

    // Convert targetVn trở lại UTC Date
    const nextSundayUtc = new Date(targetVn.getTime() - (7 * 60 + now.getTimezoneOffset()) * 60000);

    // Lấy thông tin lần chạy gần nhất
    const lastRunSetting = await this.settingModel.findOne({ key: 'SYSTEM_OPTIMIZATION_LAST_RUN' }).lean();
    let lastRun = null;
    if (lastRunSetting?.value) {
      try {
        lastRun = JSON.parse(lastRunSetting.value);
      } catch {
        lastRun = { raw: lastRunSetting.value };
      }
    }

    return {
      nextRunAt: nextSundayUtc.toISOString(),
      cronExpression: '59 23 * * 0',
      scheduleDescription: '23:59 Chủ Nhật hàng tuần (Giờ Việt Nam)',
      lastRun,
    };
  }

  // 7. Job tự động quét và hết hạn các hồ sơ Booster chưa thanh toán sau 48h
  @Cron(CronExpression.EVERY_HOUR)
  async handleExpireUnpaidBoosterApplications() {
    try {
      const now = new Date();
      const res = await this.boosterAppModel.updateMany(
        {
          paymentStatus: 'UNPAID',
          applicationStatus: 'PENDING_PAYMENT',
          expiresAt: { $lt: now },
        },
        {
          $set: {
            paymentStatus: 'EXPIRED',
            applicationStatus: 'EXPIRED',
            note: `[Tự động] Hồ sơ hết hạn thanh toán sau 48h lúc ${now.toISOString()}`,
          },
        }
      );
      if (res.modifiedCount > 0) {
        this.logger.log(`⏰ [Cron] Đã tự động hết hạn ${res.modifiedCount} hồ sơ Booster chưa nộp phí sau 48h`);
      }
    } catch (err: any) {
      this.logger.error('❌ [Cron] Lỗi khi xử lý hết hạn hồ sơ Booster:', err.message);
    }
  }

  // 8. Tự động giải ngân tiền công Booster sau thời gian đối soát (hỗ trợ cả V1 Wallet & V2 ContractorEarning)
  @Cron(CronExpression.EVERY_5_MINUTES)
  async handleAutoReleaseEscrowFunds() {
    try {
      const now = new Date();
      const v2Setting = await this.settingModel
        .findOne({ key: 'FINANCE_MODEL_V2_ENABLED' })
        .lean();
      const isV2 =
        process.env.FINANCE_MODEL_V2_ENABLED === 'true' ||
        v2Setting?.value === true ||
        v2Setting?.value === 'true';

      if (isV2) {
        await this.contractorEarningModel.updateMany(
          {
            status: ContractorEarningStatus.HELD,
            holdUntil: { $lte: now },
          },
          {
            $set: {
              status: ContractorEarningStatus.AVAILABLE,
              availableAt: now,
              note: 'Tự động mở khóa sau thời hạn đối soát',
            },
          },
        );
      }

      // Chỉ quét các đơn hàng COMPLETED có gắn hạn chót booster_hold_until rõ ràng và booster_released === false
      const eligibleOrders = await this.orderModel.find({
        status: OrderStatus.COMPLETED,
        'payment.booster_received_pending': true,
        'payment.booster_released': false, // Bắt buộc phải là false (không quét đơn cũ có released là undefined)
        'payment.booster_hold_until': { $exists: true, $ne: null, $lte: now }, // Đã đến hạn giải ngân
        boosterId: { $exists: true, $ne: null },
        $or: [
          { 'dispute.status': { $exists: false } },
          { 'dispute.status': { $in: ['RESOLVED', 'REJECTED', null] } },
        ],
      });

      for (const order of eligibleOrders) {
        if (order.dispute && order.dispute.status === 'PENDING') continue;

        const baseBoosterValue = Number(order.pricing?.booster_order_value)
          || Number(order.pricing?.booster_earnings)
          || (order.pricing?.service_fee > 0 ? Math.max(0, (order.pricing?.total_amount || 0) - order.pricing.service_fee) : 0)
          || (order.pricing?.total_amount || 0);

        if (isV2) {
          await this.contractorEarningModel.updateMany(
            {
              orderId: order._id,
              status: ContractorEarningStatus.HELD,
            },
            {
              $set: {
                status: ContractorEarningStatus.AVAILABLE,
                availableAt: now,
                note: 'Tự động mở khóa sau thời hạn đối soát',
              },
            },
          );
          order.payment.booster_released = true;
          await order.save();
          continue;
        }

        if (baseBoosterValue > 0 && order.boosterId) {
          const booster = await this.userModel.findById(order.boosterId);
          if (booster) {
            booster.pending_balance = Math.max(0, (booster.pending_balance || 0) - baseBoosterValue);
            booster.wallet_balance = (booster.wallet_balance || 0) + baseBoosterValue;
            if (booster.debt_info?.is_in_debt && booster.wallet_balance >= 0) {
              booster.debt_info.is_in_debt = false;
              booster.debt_info.reminder_count = 0;
              booster.debt_info.ban_deadline = undefined;
              booster.markModified('debt_info');
            }
            await booster.save();

            order.payment.booster_released = true;
            await order.save();

            await this.transactionModel.create({
              userId: booster._id,
              orderId: order._id,
              type: TransactionType.PAYMENT_RELEASE,
              amount: baseBoosterValue,
              balanceAfter: booster.wallet_balance,
              status: TransactionStatus.SUCCESS,
              description: `Tự động giải ngân tiền công đơn hàng #${order.orderCode || order._id.toString().slice(-6)} sau 24h đối soát an toàn`,
              metadata: {
                boosterEarnings: baseBoosterValue,
                orderCode: order.orderCode,
                releasedVia: 'AUTO_CRON_24H',
              },
            });

            const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
            await this.notificationModel.create({
              userId: booster._id,
              title: `✅ Tiền công đơn #${orderCodeDisplay} đã khả dụng`,
              message: `Đơn hàng #${orderCodeDisplay} đã qua 24h đối soát bảo đảm. Số tiền ${baseBoosterValue.toLocaleString('vi-VN')} đ đã được chuyển vào số dư khả dụng để bạn có thể rút tiền.`,
              type: 'PAYMENT',
              variant: 'success',
              link: `/wallet`,
            });

            this.logger.log(`✅ [Cron] Auto-released escrow ${baseBoosterValue}đ for booster ${booster.username} on order #${orderCodeDisplay}`);
          }
        }
      }
    } catch (err: any) {
      this.logger.error('❌ [Cron] Lỗi khi tự động giải ngân Escrow:', err.message);
    }
  }

  // Nhắc lịch buổi Coaching 1-1 tự động theo timeline T-24h, T-1h, T-10p, T-0 & Escalation T+10p
  @Cron('*/5 * * * *')
  async sendCoachingReminders() {
    try {
      const now = Date.now();
      const orders = await this.orderModel
        .find({
          serviceType: 'COACHING',
          status: { $in: [OrderStatus.PAID, OrderStatus.APPROVED, OrderStatus.IN_PROGRESS] },
          'details.scheduled_start_at': { $exists: true, $ne: null },
        })
        .populate('customerId', 'username email profile')
        .populate('boosterId', 'username email profile');

      for (const order of orders) {
        const details: any = order.details || {};
        const startAt = new Date(details.scheduled_start_at);
        if (Number.isNaN(startAt.getTime())) continue;

        const diffMin = (startAt.getTime() - now) / (60 * 1000);
        const orderCode = order.orderCode || order._id.toString().slice(-6).toUpperCase();
        const gameName = String(details.game || order.snapshot?.gameCode || 'LOL').toUpperCase();
        const coachingLabel =
          details.coaching_type_label || details.coaching_type || 'Huấn Luyện Coaching 1-1';
        const customerObj: any = order.customerId;
        const boosterObj: any = order.boosterId;
        const userIds = [customerObj?._id, boosterObj?._id].filter(Boolean);
        const customerDiscordId =
          details.customer_discord_user_id || customerObj?.profile?.discord_oauth?.discord_user_id;
        const boosterDiscordId =
          details.booster_discord_user_id || boosterObj?.profile?.discord_oauth?.discord_user_id;
        const voiceLink =
          details.discord_deep_link ||
          details.discord_invite_url ||
          `https://www.leorankgg.vn/orders/${order.orderCode || order._id}`;

        // Quá hạn 24 giờ sau giờ hẹn mà đơn vẫn ở APPROVED (chưa bắt đầu & chưa có thời lượng học chung)
        if (
          diffMin <= -24 * 60 &&
          order.status === OrderStatus.APPROVED &&
          !details.overdue_24h_flagged &&
          Number(details.voice_attendance?.overlapSeconds || 0) < 60
        ) {
          const participants = Object.values(
            (details.voice_attendance?.participants || {}) as Record<string, any>,
          );
          const hasCust = participants.some((p: any) => p.roleHint === 'CUSTOMER' && (p.inVoice || (p.totalSeconds || 0) >= 60));
          const hasBoost = participants.some((p: any) => p.roleHint === 'BOOSTER' && (p.inVoice || (p.totalSeconds || 0) >= 60));

          details.overdue_24h_flagged = true;
          details.customer_can_cancel_overdue = true;
          details.coaching_state = 'EXPIRED_NO_SHOW';
          order.details = details;
          order.markModified('details');
          await order.save();

          if (userIds.length > 0) {
            this.notificationsService
              .notifyUsers(userIds, {
                title: `Đơn Coaching #${orderCode} đã quá hạn 24 giờ`,
                message:
                  'Buổi học đã quá giờ hẹn hơn 24 giờ nhưng chưa được bắt đầu. Học viên hiện đã được mở quyền Hủy đơn & Hoàn tiền 100%, hoặc 2 bên có thể Đề xuất đổi lịch học bù.',
                type: 'ORDER_UPDATE',
                variant: 'warning',
                link: `/orders/${order._id}`,
                push: {
                  priority: 'high',
                  channelId: 'coaching-alarm',
                  orderId: order._id.toString(),
                },
              })
              .catch(() => {});
          }

          // Nếu Học viên đã có mặt trong phòng Voice mà Coach vắng mặt hoàn toàn -> báo Admin/Staff xử lý vi phạm
          if (hasCust && !hasBoost) {
            const admins = await this.userModel
              .find({ role: { $in: ['ADMIN', 'STAFF'] } })
              .select('_id')
              .lean();
            const adminIds = admins.map((a: any) => a._id);
            if (adminIds.length > 0) {
              this.notificationsService
                .notifyUsers(adminIds, {
                  title: `Cảnh báo Coach vắng mặt quá 24h (#${orderCode})`,
                  message: `Đơn Coaching #${orderCode} có log Học viên đã vào phòng Voice nhưng Coach vắng mặt quá 24 giờ. Cần kiểm tra xử phạt uy tín.`,
                  type: 'ORDER_UPDATE',
                  variant: 'error',
                  link: `/orders/${order._id}`,
                })
                .catch(() => {});
            }
          }
          continue;
        }

        // Các mốc nhắc lịch & T+10p chỉ áp dụng cho đơn đã chốt lịch (CONFIRMED)
        if (details.schedule_status !== 'CONFIRMED') continue;

        // Escalation T+10p: Kiểm tra vắng mặt (NO_SHOW) nếu quá giờ bắt đầu 10 phút
        if (diffMin <= -10 && diffMin >= -45 && !details.noshow_checked && order.status !== OrderStatus.IN_PROGRESS) {
          const participants = Object.values(
            (details.voice_attendance?.participants || {}) as Record<string, any>,
          );
          const hasCust = participants.some((p: any) => p.roleHint === 'CUSTOMER' && (p.inVoice || (p.totalSeconds || 0) >= 60));
          const hasBoost = participants.some((p: any) => p.roleHint === 'BOOSTER' && (p.inVoice || (p.totalSeconds || 0) >= 60));

          if (hasCust !== hasBoost) {
            details.noshow_checked = true;
            details.coaching_state = 'NO_SHOW_WARNING';
            order.details = details;
            order.markModified('details');
            await order.save();

            const missingLabel = hasCust ? 'Coach' : 'Học viên';
            this.notificationsService
              .notifyUsers(userIds, {
                title: `Cảnh báo vắng mặt buổi Coaching #${orderCode}`,
                message: `Đã quá 10 phút so với giờ hẹn nhưng ${missingLabel} chưa vào phòng Voice Discord. Bạn có thể liên hệ qua Chat hoặc Báo sự cố để Admin hỗ trợ.`,
                type: 'ORDER_UPDATE',
                variant: 'warning',
                link: `/orders/${order._id}`,
                push: {
                  priority: 'high',
                  channelId: 'coaching-alarm',
                  discordVoiceUrl: details.discord_deep_link || details.discord_invite_url,
                  orderId: order._id.toString(),
                },
              })
              .catch(() => {});
          }
          continue;
        }

        let targetStage: '24H' | '60M' | '10M' | '0M' | null = null;
        if (diffMin <= 2 && diffMin >= -4 && !details.reminded_0m) {
          targetStage = '0M';
        } else if (diffMin <= 13 && diffMin > 2 && !details.reminded_10m && !details.reminded_15m) {
          targetStage = '10M';
        } else if (diffMin <= 63 && diffMin > 45 && !details.reminded_60m) {
          targetStage = '60M';
        } else if (diffMin <= 24 * 60 + 5 && diffMin >= 23 * 60 + 40 && !details.reminded_24h) {
          targetStage = '24H';
        }
        if (!targetStage) continue;

        if (targetStage === '24H') {
          details.reminded_24h = true;
          details.coaching_state = 'REMINDED';
        } else if (targetStage === '60M') {
          details.reminded_60m = true;
          details.coaching_state = 'REMINDED';
        } else if (targetStage === '10M') {
          details.reminded_10m = true;
          details.reminded_15m = true;
          details.coaching_state = 'WAITING';
        } else if (targetStage === '0M') {
          details.reminded_0m = true;
        }

        order.details = details;
        order.markModified('details');
        await order.save();

        const stageMinutes =
          targetStage === '24H' ? 1440 : targetStage === '60M' ? 60 : targetStage === '10M' ? 10 : 0;

        // 1. Gửi Bell Notification + Socket Toast Realtime
        if (userIds.length > 0) {
          const title =
            targetStage === '0M'
              ? `Đến giờ học Coaching #${orderCode}!`
              : targetStage === '10M'
              ? `Coaching #${orderCode} bắt đầu sau 10 phút`
              : targetStage === '60M'
              ? `Nhắc lịch Coaching #${orderCode} (còn 1 giờ)`
              : `Nhắc lịch Coaching #${orderCode} (ngày mai)`;
          const message =
            targetStage === '0M' || targetStage === '10M'
              ? `Phòng Voice Discord đã sẵn sàng! Hãy bấm vào phòng ngay — Bot tự động chuyển trạng thái và ghi nhận thời lượng.`
              : `Buổi Coaching ${gameName} (${coachingLabel}) sắp diễn ra. Hãy chuẩn bị sẵn sàng nhé!`;

          const isUrgentAlarm = targetStage === '0M' || targetStage === '10M';
          this.notificationsService
            .notifyUsers(userIds, {
              title,
              message,
              type: 'ORDER_UPDATE',
              variant: isUrgentAlarm ? 'warning' : 'info',
              link: `/orders/${order._id}`,
              push: {
                priority: isUrgentAlarm ? 'high' : 'default',
                channelId: isUrgentAlarm ? 'coaching-alarm' : 'default',
                discordVoiceUrl: isUrgentAlarm
                  ? details.discord_deep_link || details.discord_invite_url
                  : undefined,
                orderId: order._id.toString(),
              },
            })
            .catch(() => {});
        }

        // 2. Gửi Email nhắc lịch (ở mốc 60p và 10p)
        if (targetStage === '60M' || targetStage === '10M') {
          const recipients = [
            { email: customerObj?.email, name: customerObj?.username || 'Học viên' },
            { email: boosterObj?.email, name: boosterObj?.username || 'Coach' },
          ].filter((r) => Boolean(r.email));

          for (const r of recipients) {
            this.mailService
              .sendCoachingReminderEmail({
                to: r.email,
                recipientName: r.name,
                orderCode,
                orderId: order._id.toString(),
                gameName,
                coachingLabel,
                startAt,
                minutesLeft: stageMinutes,
                discordId: details.discord_id,
              })
              .catch(() => {});
          }
        }

        // 3. Discord Bot DM trực tiếp + Auto Move Members (nếu đang ở kênh chờ) + Text-in-Voice @tag
        const dmIds = [customerDiscordId, boosterDiscordId].filter((id): id is string => Boolean(id));
        if (targetStage === '10M' || targetStage === '0M') {
          for (const dId of dmIds) {
            // Nếu user đã ngồi sẵn ở kênh chờ Voice -> Bot tự Move sang phòng Coaching luôn
            if (details.discord_voice_channel_id) {
              this.discordService
                .moveMemberToVoiceChannel(dId, details.discord_voice_channel_id)
                .catch(() => {});
            }
            this.discordService
              .sendCoachingScheduleDm(dId, {
                event: targetStage === '0M' ? 'REMINDER_0M' : 'REMINDER_10M',
                orderCode,
                gameName,
                startAt,
                hours: Number(details.hours || 1),
                voiceUrl: details.discord_deep_link || details.discord_invite_url,
                orderUrl: `https://www.leorankgg.vn/orders/${orderCode}`,
              })
              .catch(() => {});
          }

          if (details.discord_voice_channel_id) {
            this.discordService
              .sendCoachingVoicePing({
                voiceChannelId: details.discord_voice_channel_id,
                orderCode,
                orderId: order._id.toString(),
                gameName,
                coachingLabel,
                startAt,
                hours: details.hours || 1,
                customerDiscord: customerDiscordId || details.discord_id || customerObj?.profile?.discord_id,
                boosterDiscord: boosterDiscordId || boosterObj?.profile?.discord_id,
                minutesLeft: stageMinutes,
                isWelcome: false,
              })
              .catch(() => {});
          }
        }
      }
    } catch (err: any) {
      this.logger.error('[Cron] Lỗi khi nhắc lịch Coaching:', err.message);
    }
  }

  // 10. Nhắc nhở sắp hết hạn duyệt báo giá & tự động đóng báo giá quá hạn (QUOTE_SUBMITTED)
  @Cron(CronExpression.EVERY_5_MINUTES)
  async handleQuoteLifecycle() {
    try {
      const now = new Date();
      const expirySetting = await this.settingModel
        .findOne({ key: 'QUOTE_EXPIRY_HOURS' })
        .lean();
      const defaultExpiryHours = Math.max(1, Math.min(168, Number(expirySetting?.value ?? 24)));

      const pendingQuoteOrders = await this.orderModel.find({
        status: OrderStatus.QUOTE_SUBMITTED,
      });

      for (const order of pendingQuoteOrders) {
        const quotedAt = order.pricing?.quoted_at
          ? new Date(order.pricing.quoted_at)
          : new Date((order as any).updatedAt || (order as any).createdAt || now);
        const expiresAt = order.pricing?.quote_expires_at
          ? new Date(order.pricing.quote_expires_at)
          : new Date(quotedAt.getTime() + defaultExpiryHours * 3600 * 1000);

        const remainingMs = expiresAt.getTime() - now.getTime();
        const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();

        if (remainingMs <= 0) {
          const previousBoosterId = order.boosterId ? order.boosterId.toString() : null;
          order.status = OrderStatus.QUOTE_REJECTED;
          if (!order.pricing) order.pricing = {} as any;
          order.pricing.quote_expired = true;
          if (!order.timeline) order.timeline = [];
          order.timeline.push({
            status: OrderStatus.QUOTE_REJECTED,
            timestamp: now,
            note: `Hệ thống tự động đóng báo giá do quá thời hạn duyệt (${order.pricing?.quote_expiry_hours || defaultExpiryHours} giờ)`,
          });
          order.markModified('pricing');
          await order.save();

          await this.notificationsService
            .notifyUser({
              userId: order.customerId,
              title: `Báo giá đơn #${orderCodeDisplay} đã hết hạn`,
              message: `Báo giá cho đơn #${orderCodeDisplay} đã tự động đóng do quá thời hạn xác nhận & thanh toán. Bạn có thể đặt lại yêu cầu mới bất cứ lúc nào.`,
              type: 'ORDER_UPDATE',
              variant: 'warning',
              link: `/orders/${order._id}`,
            })
            .catch(() => {});

          if (previousBoosterId) {
            await this.notificationsService
              .notifyUser({
                userId: previousBoosterId,
                title: `Báo giá đơn #${orderCodeDisplay} đã hết hạn`,
                message: `Khách hàng chưa xác nhận thanh toán trong thời hạn quy định nên báo giá đơn #${orderCodeDisplay} đã tự động đóng.`,
                type: 'ORDER_UPDATE',
                variant: 'info',
              })
              .catch(() => {});
          }
          continue;
        }

        // Nhắc nhở 1 lần khi còn <= 2 tiếng trước khi hết hạn
        if (remainingMs <= 2 * 3600 * 1000 && !order.details?.quote_reminder_sent) {
          order.details = {
            ...(order.details || {}),
            quote_reminder_sent: true,
          };
          order.markModified('details');
          await order.save();

          const minsLeft = Math.max(1, Math.round(remainingMs / 60000));
          const hoursText = minsLeft >= 60 ? `${Math.floor(minsLeft / 60)} giờ ${minsLeft % 60} phút` : `${minsLeft} phút`;
          await this.notificationsService
            .notifyUser({
              userId: order.customerId,
              title: `Báo giá đơn #${orderCodeDisplay} sắp hết hạn!`,
              message: `Còn khoảng ${hoursText} để xác nhận & thanh toán báo giá ${Number(order.pricing?.total_amount || 0).toLocaleString('vi-VN')} đ cho đơn #${orderCodeDisplay}.`,
              type: 'ORDER_UPDATE',
              variant: 'warning',
              link: `/orders/${order._id}`,
            })
            .catch(() => {});
        }
      }
    } catch (err: any) {
      this.logger.error('[Cron] Lỗi khi xử lý thời hạn báo giá:', err.message);
    }
  }
}
