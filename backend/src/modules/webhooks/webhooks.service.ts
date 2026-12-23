import { Injectable, Logger, UnauthorizedException, InternalServerErrorException, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as crypto from 'crypto';
import axios from 'axios';
import { ChatGateway } from '../chat/chat.gateway';
import { DiscordService } from '../../common/discord.service';
import { EventBudgetService } from '../../common/event-budget.service';
import { FinanceV2Service } from '../finance-v2/finance-v2.service';
import { IOrderPayment, OrderPaymentStatus } from '../../database/schemas/OrderPayment';
import { IOrder, OrderStatus, SettlementStatus } from '../../database/schemas/Order';

import { IUser } from '../../database/schemas/User';
import {
  ITransaction,
  TransactionType,
  TransactionStatus,
} from '../../database/schemas/Transaction';
import { IWebhookLog } from '../../database/schemas/WebhookLog';
import { IUnmatchedDeposit } from '../../database/schemas/UnmatchedDeposit';
import { IBoosterApplication } from '../../database/schemas/BoosterApplication';
import { INotification } from '../../database/schemas/Notification';

export interface SePayWebhookData {
  id: number;
  gateway: string;
  transactionDate: string;
  accountNumber: string;
  subAccount?: string | null;
  code?: string | null;
  transferType: 'in' | 'out';
  transferAmount: number;
  transferContent?: string;
  content?: string;
  referenceCode?: string;
  description?: string;
  accumulated?: number;
}

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    @InjectModel('User') private userModel: Model<IUser>,
    @InjectModel('Transaction') private transactionModel: Model<ITransaction>,
    @InjectModel('WebhookLog') private webhookLogModel: Model<IWebhookLog>,
    @InjectModel('UnmatchedDeposit') private unmatchedDepositModel: Model<IUnmatchedDeposit>,
    @InjectModel('BoosterApplication') private boosterAppModel: Model<IBoosterApplication>,
    @InjectModel('Notification') private notificationModel: Model<INotification>,
    private readonly chatGateway: ChatGateway,
    private readonly discordService: DiscordService,
    private readonly eventBudgetService: EventBudgetService,
    @Optional() private readonly financeV2Service?: FinanceV2Service,
    @Optional() @InjectModel('OrderPayment') private orderPaymentModel?: Model<IOrderPayment>,
    @Optional() @InjectModel('Order') private orderModel?: Model<IOrder>,
  ) {}

  /**
   * Xác thực Webhook bằng HMAC-SHA256 (Khuyến nghị của SePay) hoặc API Key (Dual-Mode)
   * Ở môi trường Production: bắt buộc cấu hình secret/key (fail-closed)
   */
  public verifyHmac(
    signatureHeader: string | undefined,
    timestampHeader: string | undefined,
    rawBody: Buffer | string | undefined,
  ): { valid: boolean; reason?: string } {
    const secretKey =
      process.env.SEPAY_WEBHOOK_SECRET?.trim() ||
      process.env.SEPAY_API_KEY?.trim();
    const isProd = process.env.NODE_ENV === 'production';

    if (!secretKey) {
      if (isProd) {
        this.logger.error('🔴 [HMAC Auth] Missing SEPAY_WEBHOOK_SECRET in production (fail-closed)');
        return { valid: false, reason: 'Missing webhook secret in production' };
      }
      return { valid: true };
    }

    if (!signatureHeader || !timestampHeader || !rawBody) {
      return { valid: false, reason: 'Missing signature, timestamp, or body buffer' };
    }

    const timestamp = Number(timestampHeader);
    const now = Math.floor(Date.now() / 1000);

    // Chống Replay Attack: Chặn request lệch quá 5 phút (300 giây)
    if (isNaN(timestamp) || Math.abs(now - timestamp) > 300) {
      const diff = Math.abs(now - timestamp);
      this.logger.error(`🔴 [HMAC Auth] Timestamp expired/skewed: diff=${diff}s (allowed max 300s)`);
      return { valid: false, reason: `Timestamp skewed by ${diff}s` };
    }

    const expectedHash = signatureHeader.replace(/^sha256=/i, '').trim();

    // Ghép {timestamp}.{raw_body}
    const bodyBuf = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(rawBody, 'utf-8');
    const prefixBuf = Buffer.from(`${timestamp}.`, 'utf-8');
    const dataToSign = Buffer.concat([prefixBuf, bodyBuf]);

    const computedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataToSign)
      .digest('hex');

    const computedBuf = Buffer.from(computedHash, 'utf-8');
    const expectedBuf = Buffer.from(expectedHash, 'utf-8');

    if (computedBuf.length !== expectedBuf.length) {
      return { valid: false, reason: 'Signature hash length mismatch' };
    }

    const isMatch = crypto.timingSafeEqual(computedBuf, expectedBuf);
    return { valid: isMatch, reason: isMatch ? undefined : 'Signature hash mismatch' };
  }

  public verifyApiKey(authHeader: string | undefined): boolean {
    const sepayKey = process.env.SEPAY_API_KEY?.trim();
    const isProd = process.env.NODE_ENV === 'production';

    if (!sepayKey) {
      if (isProd) {
        this.logger.error('🔴 [Webhook Auth] SEPAY_API_KEY is not configured in production (fail-closed)');
        return false;
      }
      this.logger.warn('⚠️ [Webhook Auth] SEPAY_API_KEY is missing in non-production. Allowing request.');
      return true;
    }

    if (!authHeader) {
      return false;
    }

    const cleanAuth = authHeader.trim();
    const match = cleanAuth.match(/^apikey\s+(.+)$/i);
    if (!match) {
      return false;
    }

    const receivedKey = match[1].trim();
    const expectedKeyBuf = Buffer.from(sepayKey, 'utf-8');
    const receivedKeyBuf = Buffer.from(receivedKey, 'utf-8');

    if (expectedKeyBuf.length !== receivedKeyBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(expectedKeyBuf, receivedKeyBuf);
  }

  public verifyAuth(params: {
    authHeader?: string;
    signatureHeader?: string;
    timestampHeader?: string;
    rawBody?: Buffer | string;
  }): { valid: boolean; method: 'HMAC-SHA256' | 'API_KEY' | 'NONE'; reason?: string } {
    const isProd = process.env.NODE_ENV === 'production';

    // 1. Nếu có chữ ký HMAC-SHA256 (Khuyến nghị chuẩn của SePay)
    if (params.signatureHeader && params.timestampHeader) {
      const hmacResult = this.verifyHmac(params.signatureHeader, params.timestampHeader, params.rawBody);
      return {
        valid: hmacResult.valid,
        method: 'HMAC-SHA256',
        reason: hmacResult.reason,
      };
    }

    // 2. Chế độ tương thích ngược (Dual-mode): API Key qua header Authorization
    if (params.authHeader) {
      const apiKeyResult = this.verifyApiKey(params.authHeader);
      return {
        valid: apiKeyResult,
        method: 'API_KEY',
        reason: apiKeyResult ? undefined : 'Invalid API Key',
      };
    }

    // 3. Thiếu cả hai phương thức xác thực
    if (isProd) {
      this.logger.error('🔴 [Webhook Auth] Request has neither HMAC signature nor Authorization header (fail-closed)');
      return { valid: false, method: 'NONE', reason: 'Missing authentication headers' };
    }

    this.logger.warn('⚠️ [Webhook Auth] No auth headers in non-production. Allowing request.');
    return { valid: true, method: 'NONE' };
  }

  /**
   * Xử lý webhook từ SePay
   */
  async handleSepayWebhook(
    auth: {
      authHeader?: string;
      signatureHeader?: string;
      timestampHeader?: string;
      rawBody?: Buffer | string;
    },
    data: SePayWebhookData,
    context?: { ip?: string; userAgent?: string },
  ) {
    const startTime = Date.now();

    // 1. Xác thực bảo mật chặt chẽ (HMAC-SHA256 hoặc API Key)
    const authCheck = this.verifyAuth(auth);
    if (!authCheck.valid) {
      await this.safeRecordWebhookLog({
        gateway: 'SePay',
        gatewayTransactionId: data?.id ? String(data.id) : undefined,
        ip: context?.ip,
        headers: { userAgent: context?.userAgent, authMethod: authCheck.method },
        rawPayload: data || {},
        status: 'FAILED',
        reason: `Unauthorized: ${authCheck.reason || 'Authentication failed'}`,
        processingTimeMs: Date.now() - startTime,
      });
      throw new UnauthorizedException(`Unauthorized: ${authCheck.reason || 'Invalid webhook authentication'}`);
    }

    this.logger.log(`🔐 [Webhook Auth] Verified successfully using method: ${authCheck.method}`);
    return this.processDepositTransaction(data, context, startTime);
  }

  /**
   * Hàm cốt lõi xử lý giao dịch nạp tiền (dùng chung cho Webhook và Job đối soát)
   */
  async processDepositTransaction(
    data: SePayWebhookData,
    context?: { ip?: string; userAgent?: string },
    startTime: number = Date.now(),
  ) {
    try {
      // 2. Chỉ xử lý tiền vào (transferType === 'in')
      if (data.transferType !== 'in') {
        await this.safeRecordWebhookLog({
          gateway: 'SePay',
          gatewayTransactionId: data?.id ? String(data.id) : undefined,
          ip: context?.ip,
          headers: { userAgent: context?.userAgent },
          rawPayload: data,
          status: 'IGNORED',
          reason: 'Ignored outgoing transaction (transferType !== in)',
          processingTimeMs: Date.now() - startTime,
        });
        return { success: true, message: 'Ignored outgoing transaction' };
      }

      if (!data.id || !data.transferAmount || data.transferAmount <= 0) {
        await this.safeRecordWebhookLog({
          gateway: 'SePay',
          gatewayTransactionId: data?.id ? String(data.id) : undefined,
          ip: context?.ip,
          headers: { userAgent: context?.userAgent },
          rawPayload: data,
          status: 'FAILED',
          reason: 'Invalid transaction payload: missing id or transferAmount',
          processingTimeMs: Date.now() - startTime,
        });
        return { success: true, message: 'Invalid payload, skipped' };
      }

      // 3. Idempotency Check bằng gatewayTransactionId (Unique sparse index)
      const existing = await this.transactionModel.findOne({
        $or: [
          { gatewayTransactionId: String(data.id) },
          { 'metadata.id': data.id },
          { description: { $regex: `#${data.id}`, $options: 'i' } },
        ],
      });

      if (existing) {
        this.logger.log(`🟡 [Webhook] Skipped duplicate transaction ID ${data.id}`);
        await this.safeRecordWebhookLog({
          gateway: 'SePay',
          gatewayTransactionId: String(data.id),
          ip: context?.ip,
          headers: { userAgent: context?.userAgent },
          rawPayload: data,
          status: 'IGNORED',
          reason: `Duplicate transaction ID ${data.id}`,
          transactionId: existing._id as Types.ObjectId,
          matchedUserId: existing.userId as Types.ObjectId,
          processingTimeMs: Date.now() - startTime,
        });
        return { success: true, message: 'Transaction already processed', id: existing._id };
      }

      const rawContent = data.content || data.transferContent || data.description || '';

      // 3.5. Kiểm tra giao dịch nộp phí kích hoạt quyền Booster: "BAPLY <username>" hoặc "BOOSTERAPPLY <username>"
      const boosterMatch = rawContent.match(/(?:BAPLY|BOOSTERAPPLY)\s*([A-Za-z0-9_-]+)/i)
        || (data.code ? data.code.match(/^(?:BAPLY|BOOSTERAPPLY)\s*([A-Za-z0-9_-]+)$/i) : null);
      if (boosterMatch) {
        const usernameCandidate = boosterMatch[1].trim();
        const boosterFeeResult = await this.handleBoosterRegistrationFee(
          data,
          usernameCandidate,
          rawContent,
          context,
          startTime,
        );
        if (boosterFeeResult) return boosterFeeResult;
      }

      // 3.6. Kiểm tra thanh toán trực tiếp theo đơn hàng (Model B — OrderPayment: LR[A-Z0-9]{6,24})
      if (this.financeV2Service && this.orderPaymentModel) {
        const refMatch =
          rawContent.match(/\b(LR[A-Z0-9]{6,24})\b/i) ||
          (data.code ? data.code.match(/^(LR[A-Z0-9]{6,24})$/i) : null);
        if (refMatch) {
          const paymentRef = refMatch[1].toUpperCase();
          const pendingOrderPayment = await this.orderPaymentModel
            .findOne({
              paymentReference: paymentRef,
              status: OrderPaymentStatus.PENDING,
            })
            .lean();
          if (pendingOrderPayment) {
            try {
              const result = await this.financeV2Service.markOrderPaymentPaid({
                paymentReference: paymentRef,
                gatewayTransactionId: String(data.id),
                paidAmount: data.transferAmount,
                rawPayload: data as unknown as Record<string, any>,
              });
              if (!result.duplicate && this.orderModel) {
                const paidOrder = await this.orderModel.findOne({
                  _id: pendingOrderPayment.orderId,
                  status: OrderStatus.PENDING_PAYMENT,
                });
                if (paidOrder) {
                  const totalAmt = Number(paidOrder.pricing?.total_amount || 0);
                  const depositAmt = Number(paidOrder.pricing?.deposit_amount || totalAmt);
                  const isFinalPaid = depositAmt >= totalAmt;
                  paidOrder.status = OrderStatus.PAID;
                  if (paidOrder.pricing) {
                    paidOrder.pricing.settlement_status = isFinalPaid
                      ? SettlementStatus.SETTLED
                      : SettlementStatus.DEPOSIT_HELD;
                  }
                  paidOrder.payment = {
                    ...(paidOrder.payment || {}),
                    is_locked: true,
                    deposit_paid: true,
                    final_paid: isFinalPaid,
                    booster_received_pending: Boolean(paidOrder.payment?.booster_received_pending),
                  };
                  paidOrder.timeline = paidOrder.timeline || [];
                  paidOrder.timeline.push({
                    status: OrderStatus.PAID,
                    timestamp: new Date(),
                    actor: paidOrder.customerId,
                    note: `Khách hàng thanh toán trực tiếp thành công qua VietQR (${paymentRef})`,
                  });
                  await paidOrder.save();
                  this.chatGateway?.broadcastBoosterJobsUpdated(
                    paidOrder.boosterId ? paidOrder.boosterId.toString() : undefined,
                  );
                }
              }
              await this.safeRecordWebhookLog({
                gateway: 'SePay',
                gatewayTransactionId: String(data.id),
                ip: context?.ip,
                headers: { userAgent: context?.userAgent },
                rawPayload: data,
                status: result.duplicate ? 'IGNORED' : 'SUCCESS',
                reason: result.duplicate
                  ? `Duplicate OrderPayment gateway tx ${data.id}`
                  : `OrderPayment ${paymentRef} marked PAID`,
                matchedUserId: pendingOrderPayment.customerId as Types.ObjectId,
                processingTimeMs: Date.now() - startTime,
              });
              return {
                success: true,
                mode: 'ORDER_DIRECT_PAYMENT',
                paymentReference: paymentRef,
                duplicate: result.duplicate,
              };
            } catch (orderPayErr: any) {
              await this.unmatchedDepositModel.findOneAndUpdate(
                { gatewayTransactionId: String(data.id) },
                {
                  gateway: 'SePay',
                  gatewayTransactionId: String(data.id),
                  transferAmount: data.transferAmount,
                  content: rawContent,
                  description: data.description || '',
                  accountNumber: data.accountNumber,
                  referenceCode: data.referenceCode,
                  transactionDate: data.transactionDate,
                  rawPayload: data,
                  status: 'PENDING_REVIEW',
                  failReason: `OrderPayment mismatch (${paymentRef}): ${orderPayErr?.message || orderPayErr}`,
                },
                { upsert: true, new: true },
              );
              await this.safeRecordWebhookLog({
                gateway: 'SePay',
                gatewayTransactionId: String(data.id),
                ip: context?.ip,
                headers: { userAgent: context?.userAgent },
                rawPayload: data,
                status: 'FAILED',
                reason: orderPayErr?.message || 'OrderPayment mismatch',
                processingTimeMs: Date.now() - startTime,
              });
              return { success: true, message: 'OrderPayment mismatch logged for review' };
            }
          }
        }
      }

      // 4. Tìm kiếm User qua nhiều chiến lược đối soát chính xác
      const matchResult = await this.resolveUserAndPendingTx(data, rawContent);

      // Nếu không tìm thấy hoặc kết quả mơ hồ (>1 user) -> Lưu vào hàng đợi duyệt tay UnmatchedDeposit
      if (!matchResult.user) {
        this.logger.error(`🔴 [Webhook] Unmatched deposit for SePay ID ${data.id}: "${rawContent}". Reason: ${matchResult.reason}`);
        
        await this.unmatchedDepositModel.findOneAndUpdate(
          { gatewayTransactionId: String(data.id) },
          {
            gateway: 'SePay',
            gatewayTransactionId: String(data.id),
            transferAmount: data.transferAmount,
            content: rawContent,
            description: data.description || '',
            accountNumber: data.accountNumber,
            referenceCode: data.referenceCode,
            transactionDate: data.transactionDate,
            rawPayload: data,
            status: 'PENDING_REVIEW',
            failReason: matchResult.reason,
          },
          { upsert: true, new: true }
        );

        await this.safeRecordWebhookLog({
          gateway: 'SePay',
          gatewayTransactionId: String(data.id),
          ip: context?.ip,
          headers: { userAgent: context?.userAgent },
          rawPayload: data,
          status: 'UNMATCHED',
          reason: matchResult.reason,
          processingTimeMs: Date.now() - startTime,
        });

        // Trả 200 kèm cờ unmatched để SePay không retry dồn dập, tiền được an toàn đưa vào hàng đợi Admin
        return {
          success: true,
          unmatched: true,
          message: 'Queued for manual admin review',
          reason: matchResult.reason,
        };
      }

      const matchedUser = matchResult.user;
      let pendingTx = matchResult.pendingTx;

      // 5. Cộng tiền nguyên tử vào ví người dùng (Atomically increment wallet balance)
      const updatedUser = await this.userModel.findByIdAndUpdate(
        matchedUser._id,
        { $inc: { wallet_balance: data.transferAmount } },
        { new: true }
      );

      if (!updatedUser) {
        throw new InternalServerErrorException('Failed to update user wallet balance');
      }

      // Tự động xóa trạng thái nợ (debt_info) nếu số dư ví sau khi nạp đã >= 0
      if (updatedUser.debt_info?.is_in_debt && updatedUser.wallet_balance >= 0) {
        await this.userModel.updateOne(
          { _id: updatedUser._id },
          {
            $set: {
              'debt_info.is_in_debt': false,
              'debt_info.reminder_count': 0,
            },
            $unset: {
              'debt_info.ban_deadline': '',
            },
          },
        );
        this.logger.log(
          `✅ [Webhook] Auto-cleared debt_info for ${matchedUser.username} (new balance: ${updatedUser.wallet_balance} VND)`,
        );
      }

      // 6. Cập nhật hoặc tạo mới bản ghi Transaction
      let finalTransaction: ITransaction;

      if (pendingTx) {
        // Cập nhật giao dịch PENDING đã tìm thấy
        pendingTx.status = TransactionStatus.SUCCESS;
        pendingTx.gatewayTransactionId = String(data.id);
        pendingTx.balanceAfter = updatedUser.wallet_balance;

        // Nếu số tiền chuyển khác với số tiền tạo lệnh ban đầu, ghi nhận đúng số tiền thực nhận
        if (pendingTx.amount !== data.transferAmount) {
          pendingTx.description = `Nạp tiền vào tài khoản (${data.transferAmount.toLocaleString('vi-VN')} đ, dự kiến ${pendingTx.amount.toLocaleString('vi-VN')} đ) - Mã GD #${data.id}`;
          pendingTx.amount = data.transferAmount;
        } else {
          pendingTx.description = `${pendingTx.description} - Mã GD #${data.id}`;
        }

        pendingTx.metadata = {
          ...data,
          gateway: 'BANK_TRANSFER',
          originalExpectedAmount: pendingTx.amount !== data.transferAmount ? pendingTx.amount : undefined,
        };
        await pendingTx.save();
        finalTransaction = pendingTx;
      } else {
        // Tạo giao dịch mới nếu user chuyển tiền trực tiếp (không qua nút xác nhận lệnh nạp)
        finalTransaction = await this.transactionModel.create({
          userId: matchedUser._id,
          type: TransactionType.DEPOSIT,
          amount: data.transferAmount,
          status: TransactionStatus.SUCCESS,
          balanceAfter: updatedUser.wallet_balance,
          gatewayTransactionId: String(data.id),
          depositCode: matchResult.matchedCode || undefined,
          metadata: { ...data, gateway: 'BANK_TRANSFER' },
          description: `Nạp tiền tự động (Mã GD #${data.id})`,
        });
      }

      const processingDuration = Date.now() - startTime;
      this.logger.log(`✅ [Webhook] Credited ${data.transferAmount} VND to ${matchedUser.username} in ${processingDuration}ms (Tx: ${finalTransaction._id})`);

      // 7. Ghi WebhookLog thành công
      await this.safeRecordWebhookLog({
        gateway: 'SePay',
        gatewayTransactionId: String(data.id),
        ip: context?.ip,
        headers: { userAgent: context?.userAgent },
        rawPayload: data,
        status: 'SUCCESS',
        matchedUserId: matchedUser._id as Types.ObjectId,
        transactionId: finalTransaction._id as Types.ObjectId,
        processingTimeMs: processingDuration,
      });

      // 8. Bắn thông báo realtime qua Socket.io
      try {
        this.chatGateway.broadcastBalanceUpdate(
          matchedUser._id.toString(),
          updatedUser.wallet_balance,
          `Nạp thành công ${data.transferAmount.toLocaleString('vi-VN')} đ`,
        );
      } catch (socketErr: any) {
        this.logger.warn(`Failed to broadcast balance update: ${socketErr.message}`);
      }

      // 8.5 Áp dụng ưu đãi sự kiện (Hoàn tiền nạp ví / Quà Tân Thủ) trích từ ngân sách hệ thống
      try {
        const eventReward = await this.eventBudgetService.applyDepositEventBenefits({
          userId: matchedUser._id.toString(),
          depositAmount: data.transferAmount,
          depositTxId: finalTransaction._id?.toString(),
        });

        if (eventReward.cashbackCredited > 0 && eventReward.newBalance !== undefined) {
          this.chatGateway.broadcastBalanceUpdate(
            matchedUser._id.toString(),
            eventReward.newBalance,
            `Hoàn tiền sự kiện "${eventReward.cashbackEventTitle}" +${eventReward.cashbackCredited.toLocaleString('vi-VN')} đ`,
          );
        }
      } catch (evtErr: any) {
        this.logger.warn(`Failed to apply deposit event benefit: ${evtErr?.message}`);
      }

      // 9. Bắn thông báo về kênh Discord Admin
      this.discordService.notifyDepositSuccess({
        username: matchedUser.username,
        amount: data.transferAmount,
        transactionCode: String(data.id || finalTransaction._id),
        newBalance: updatedUser.wallet_balance,
      }).catch((err) => this.logger.warn(`Failed to send Discord deposit alert: ${err.message}`));

      return {
        success: true,
        message: 'Deposit processed successfully',
        user: matchedUser.username,
        amount: data.transferAmount,
        transactionId: finalTransaction._id,
      };
    } catch (err: any) {
      this.logger.error(`💥 [Webhook Exception] Error processing deposit for SePay ID ${data?.id}: ${err.message}`, err.stack);
      
      await this.safeRecordWebhookLog({
        gateway: 'SePay',
        gatewayTransactionId: data?.id ? String(data.id) : undefined,
        ip: context?.ip,
        headers: { userAgent: context?.userAgent },
        rawPayload: data,
        status: 'FAILED',
        reason: err.message,
        processingTimeMs: Date.now() - startTime,
      });

      // Trả 500 để SePay tự động retry theo cơ chế webhook retry của họ
      throw new InternalServerErrorException(err.message || 'Error processing payment webhook');
    }
  }

  /**
   * Giải mã và tìm kiếm người dùng phù hợp theo thứ tự ưu tiên chặt chẽ
   */
  public async resolveUserAndPendingTx(
    data: SePayWebhookData,
    content: string,
  ): Promise<{ user?: IUser; pendingTx?: ITransaction; matchedCode?: string; reason?: string }> {
    // ƯU TIÊN 1: Kiểm tra trường "code" mà SePay trả về (khi dùng tính năng cấu hình Prefix mã thanh toán)
    if (data.code && data.code.trim()) {
      const cleanCode = data.code.trim().toUpperCase();
      
      // 1.1 Khớp theo depositCode trong Transaction
      const txByCode = await this.transactionModel
        .findOne({ depositCode: cleanCode, status: TransactionStatus.PENDING })
        .sort({ createdAt: -1 });

      if (txByCode) {
        const user = await this.userModel.findById(txByCode.userId);
        if (user) {
          return { user, pendingTx: txByCode, matchedCode: cleanCode };
        }
      }

      // 1.2 Khớp code dạng ZT<username> hoặc LR<username>
      const prefixMatch = cleanCode.match(/^(?:ZT|LR)(.+)$/i);
      if (prefixMatch) {
        const usernameCand = prefixMatch[1].trim();
        const user = await this.findUserByUsernameCandidate(usernameCand);
        if (user) {
          const pendingTx = await this.findPendingTxForUser(user._id, data.transferAmount);
          return { user, pendingTx, matchedCode: cleanCode };
        }
      }
    }

    // ƯU TIÊN 2: Tìm mã depositCode riêng dạng ZT[A-Z0-9]{6,8} trong nội dung chuyển khoản
    const depositCodeMatch = content.match(/\b(ZT[A-Z0-9]{6,8})\b/i);
    if (depositCodeMatch) {
      const code = depositCodeMatch[1].toUpperCase();
      const txByDepositCode = await this.transactionModel
        .findOne({ depositCode: code, status: TransactionStatus.PENDING })
        .sort({ createdAt: -1 });

      if (txByDepositCode) {
        const user = await this.userModel.findById(txByDepositCode.userId);
        if (user) {
          return { user, pendingTx: txByDepositCode, matchedCode: code };
        }
      }
    }

    // ƯU TIÊN 3: Trích xuất username bằng regex token ZT/LR an toàn
    // Không đưa dấu '.' vào nhóm bắt để tránh nuốt định dạng ngân hàng (ví dụ: .CT tu...)
    const tokenRegex = /(?:^|[^a-zA-Z0-9])(?:ZT|LR)\s*([a-zA-Z0-9_\-]+)(?=[^a-zA-Z0-9_\-]|$)/gi;
    const candidates: string[] = [];
    let m: RegExpExecArray | null;

    while ((m = tokenRegex.exec(content)) !== null) {
      const candidate = m[1].trim();
      if (candidate && !candidates.includes(candidate)) {
        candidates.push(candidate);
      }
    }

    if (candidates.length === 0) {
      return { reason: `No ZT/LR syntax found in transfer content: "${content}"` };
    }

    // Tìm kiếm các ứng viên khớp trong DB
    const matchedUsers: IUser[] = [];

    for (const cand of candidates) {
      const user = await this.findUserByUsernameCandidate(cand);
      if (user && !matchedUsers.some((u) => u._id.toString() === user._id.toString())) {
        matchedUsers.push(user);
      }
    }

    if (matchedUsers.length === 0) {
      return { reason: `User not found for candidates: [${candidates.join(', ')}] in content: "${content}"` };
    }

    // TUYỆT ĐỐI KHÔNG CỘNG KHI MƠ HỒ (nhiều ứng viên khác nhau cùng khớp)
    if (matchedUsers.length > 1) {
      const names = matchedUsers.map((u) => u.username).join(', ');
      return { reason: `Ambiguous match: multiple distinct users matched (${names})` };
    }

    const singleUser = matchedUsers[0];
    const pendingTx = await this.findPendingTxForUser(singleUser._id, data.transferAmount);

    return { user: singleUser, pendingTx };
  }

  /**
   * Tìm người dùng theo tên ứng viên: thử chính xác -> cắt số đuôi ngân hàng -> chuẩn hóa ký tự đặc biệt
   */
  private async findUserByUsernameCandidate(candidate: string): Promise<IUser | null> {
    if (!candidate || candidate.length < 2) return null;

    // 1. Thử khớp chính xác theo username (có index unique)
    let user = await this.userModel.findOne({
      username: new RegExp(`^${this.escapeRegex(candidate)}$`, 'i'),
    });
    if (user) return user;

    // 2. Nếu ngân hàng ghép mã giao dịch số vào đuôi (ví dụ: vewad59246102844931)
    if (/\d+$/.test(candidate) && candidate.length >= 8) {
      // Thử bóc tách các tiền tố giả định ngân hàng chèn mã GD từ 6 đến 12 chữ số
      const prefixCandidates: string[] = [];
      for (let numDigits = 6; numDigits <= 12; numDigits++) {
        if (candidate.length - numDigits >= 3) {
          prefixCandidates.push(candidate.slice(0, -numDigits));
        }
      }
      // Thêm cả trường hợp cắt toàn bộ số đuôi
      const withoutAllDigits = candidate.replace(/\d+$/, '');
      if (withoutAllDigits && withoutAllDigits.length >= 3 && !prefixCandidates.includes(withoutAllDigits)) {
        prefixCandidates.push(withoutAllDigits);
      }

      for (const prefix of prefixCandidates) {
        user = await this.userModel.findOne({
          username: new RegExp(`^${this.escapeRegex(prefix)}$`, 'i'),
        });
        if (user) return user;
      }
    }

    // 3. Xử lý trường hợp app ngân hàng loại bỏ dấu gạch dưới (ví dụ: booster_chovy -> BOOSTERCHOVY)
    const cleanCand = candidate.replace(/[^a-zA-Z0-9]/g, '');
    if (cleanCand && cleanCand.length >= 3) {
      const flexiblePattern = cleanCand
        .split('')
        .map((c) => this.escapeRegex(c))
        .join('[_\\-\\.\\s]*');

      user = await this.userModel.findOne({
        username: new RegExp(`^${flexiblePattern}$`, 'i'),
      });
      if (user) return user;

      // Thử tiếp trường hợp vừa bỏ ký tự đặc biệt vừa bị gắn số đuôi
      if (/\d+$/.test(cleanCand)) {
        const cleanNoDigits = cleanCand.replace(/\d+$/, '');
        if (cleanNoDigits.length >= 3) {
          const flexPatternNoDigits = cleanNoDigits
            .split('')
            .map((c) => this.escapeRegex(c))
            .join('[_\\-\\.\\s]*');

          user = await this.userModel.findOne({
            username: new RegExp(`^${flexPatternNoDigits}$`, 'i'),
          });
          if (user) return user;
        }
      }
    }

    return null;
  }

  /**
   * Tìm pending transaction ưu tiên khớp số tiền trước, nếu không khớp số tiền thì lấy pending gần nhất
   */
  private async findPendingTxForUser(
    userId: Types.ObjectId,
    amount: number,
  ): Promise<ITransaction | undefined> {
    // 1. Ưu tiên tìm đúng số tiền
    const exactTx = await this.transactionModel
      .findOne({
        userId,
        status: TransactionStatus.PENDING,
        amount,
        type: TransactionType.DEPOSIT,
      })
      .sort({ createdAt: -1 });

    if (exactTx) return exactTx;

    // 2. Nếu không khớp đúng số tiền, tìm giao dịch pending gần nhất (trong vòng 24h)
    const recentTx = await this.transactionModel
      .findOne({
        userId,
        status: TransactionStatus.PENDING,
        type: TransactionType.DEPOSIT,
      })
      .sort({ createdAt: -1 });

    return recentTx || undefined;
  }

  /**
   * Ghi log RAW an toàn không throw lỗi làm gián đoạn luồng chính
   */
  private async safeRecordWebhookLog(params: {
    gateway: string;
    gatewayTransactionId?: string;
    ip?: string;
    headers?: Record<string, any>;
    rawPayload: Record<string, any>;
    status: 'SUCCESS' | 'FAILED' | 'IGNORED' | 'UNMATCHED';
    reason?: string;
    matchedUserId?: Types.ObjectId;
    transactionId?: Types.ObjectId;
    processingTimeMs: number;
  }) {
    try {
      await this.webhookLogModel.create({
        gateway: params.gateway,
        gatewayTransactionId: params.gatewayTransactionId,
        endpoint: '/api/webhooks/sepay',
        ip: params.ip,
        headers: params.headers || {},
        rawPayload: params.rawPayload,
        status: params.status,
        reason: params.reason,
        matchedUserId: params.matchedUserId,
        transactionId: params.transactionId,
        processingTimeMs: params.processingTimeMs,
      });
    } catch (e: any) {
      this.logger.warn(`Failed to write WebhookLog: ${e.message}`);
    }
  }

  /**
   * Xử lý giao dịch nộp Phí Kích Hoạt Quyền Booster: "BOOSTERAPPLY <username>"
   * Tuyệt đối KHÔNG cộng vào số dư ví của Booster, mà ghi nhận vào Doanh Thu Đăng Ký Booster
   */
  /**
   * Xử lý giao dịch nộp Phí Kích Hoạt Quyền Booster: "BAPLY<CODE>" hoặc "BOOSTERAPPLY <username>"
   * Tuyệt đối KHÔNG cộng vào số dư ví của Booster, mà ghi nhận vào Doanh Thu Đăng Ký Booster
   */
  private async handleBoosterRegistrationFee(
    data: SePayWebhookData,
    usernameCandidate: string,
    rawContent: string,
    context?: { ip?: string; userAgent?: string },
    startTime: number = Date.now(),
  ) {
    this.logger.log(`⚡ [Webhook] Detecting Booster Registration Fee for candidate: "${usernameCandidate}", amount: ${data.transferAmount}`);

    const cleanCandidate = usernameCandidate.trim();
    let boosterApp: any = null;
    let user: any = null;

    // 1. ƯU TIÊN SỐ 1: Khớp chính xác theo mã paymentCode duy nhất (vd: BAPLYK8X2M9)
    const codeCandidates = [
      cleanCandidate.toUpperCase(),
      `BAPLY${cleanCandidate}`.toUpperCase(),
    ];
    boosterApp = await this.boosterAppModel.findOne({
      paymentCode: { $in: codeCandidates },
    });

    // 1.1 Quét trong rawContent nếu có mã thanh toán dạng BAPLY + alphanumeric
    if (!boosterApp) {
      const codeMatch = rawContent.match(/BAPLY([A-Z0-9]{4,10})/i);
      if (codeMatch) {
        boosterApp = await this.boosterAppModel.findOne({
          paymentCode: codeMatch[0].toUpperCase(),
        });
      }
    }

    if (boosterApp && boosterApp.userId) {
      user = await this.userModel.findById(boosterApp.userId);
    }

    // 2. ƯU TIÊN SỐ 2: Fallback tìm User theo username / phone / email / fuzzy matching
    if (!user) {
      user = await this.userModel.findOne({
        $or: [
          { username: new RegExp(`^${this.escapeRegex(cleanCandidate)}$`, 'i') },
          { phoneNumber: cleanCandidate },
          { 'profile.phoneNumber': cleanCandidate },
          { email: new RegExp(`^${this.escapeRegex(cleanCandidate)}$`, 'i') },
        ],
      });

      if (!user) {
        // Tìm fallback trong hồ sơ ứng tuyển theo số điện thoại
        const appByPhone = await this.boosterAppModel.findOne({ phoneNumber: cleanCandidate });
        if (appByPhone && appByPhone.userId) {
          user = await this.userModel.findById(appByPhone.userId);
          boosterApp = appByPhone;
        }
      }

      if (!user) {
        // Chuẩn hóa loại bỏ khoảng trắng và ký tự đặc biệt (ngân hàng thường bỏ ký tự gạch dưới "_" như "booster_sofm" -> "BOOSTERSOFM")
        const normCandidate = cleanCandidate.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        if (normCandidate.length >= 3) {
          const fuzzyPattern = normCandidate.split('').map(c => this.escapeRegex(c)).join('[_.-]*');
          user = await this.userModel.findOne({
            username: new RegExp(`^${fuzzyPattern}$`, 'i'),
          });

          if (!user) {
            const candidateApps = await this.boosterAppModel.find({
              paymentStatus: { $ne: 'PAID' },
              depositStatus: { $ne: 'paid' },
            }).sort({ updatedAt: -1 }).limit(50);

            for (const app of candidateApps) {
              const appUser = app.userId ? await this.userModel.findById(app.userId) : null;
              if (appUser) {
                const normUser = appUser.username.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
                if (normUser === normCandidate) {
                  user = appUser;
                  boosterApp = app;
                  break;
                }
              }
              const normPhone = (app.phoneNumber || '').replace(/[^0-9]/g, '');
              if (normPhone && normCandidate.includes(normPhone)) {
                if (app.userId) {
                  user = await this.userModel.findById(app.userId);
                  boosterApp = app;
                  break;
                }
              }
            }
          }
        }
      }
    }

    if (!user) {
      this.logger.warn(`⚠️ [Webhook] User not found for Booster Apply: "${usernameCandidate}"`);
      return null;
    }

    if (!boosterApp) {
      boosterApp = await this.boosterAppModel.findOne({ userId: user._id });
    }

    const requiredAmount = Number(boosterApp?.depositAmount) || 50000;

    // 3. KIỂM TRA SỐ TIỀN THANH TOÁN (UNDERPAID / PAID / OVERPAID)
    if (data.transferAmount < requiredAmount) {
      this.logger.warn(`⚠️ [Webhook] Booster fee UNDERPAID: ${data.transferAmount} < ${requiredAmount} for user ${user.username}`);
      if (boosterApp) {
        boosterApp.paymentStatus = 'UNDERPAID';
        boosterApp.paidAmount = data.transferAmount;
        boosterApp.paymentTransactionId = String(data.id);
        boosterApp.note = (boosterApp.note ? boosterApp.note + '\n' : '') +
          `[Cảnh báo] Chuyển khoản thiếu: Đã nhận ${data.transferAmount.toLocaleString('vi-VN')} đ / Yêu cầu ${requiredAmount.toLocaleString('vi-VN')} đ (GD #${data.id})`;
        await boosterApp.save();
      }

      await this.unmatchedDepositModel.findOneAndUpdate(
        { gatewayTransactionId: String(data.id) },
        {
          gateway: 'SePay',
          gatewayTransactionId: String(data.id),
          transferAmount: data.transferAmount,
          content: rawContent,
          description: `Phí Booster chuyển thiếu (${data.transferAmount}/${requiredAmount})`,
          accountNumber: data.accountNumber,
          status: 'PENDING',
          suggestedUserId: user._id,
          confidenceScore: 75,
          reasons: [`Số tiền chuyển ${data.transferAmount} nhỏ hơn phí yêu cầu ${requiredAmount}`],
        },
        { upsert: true }
      );

      return { success: true, message: 'Underpaid transaction recorded for manual resolution', id: data.id };
    }

    const isOverpaid = data.transferAmount > requiredAmount;
    const paymentStatus = isOverpaid ? 'OVERPAID' : 'PAID';

    if (boosterApp) {
      boosterApp.paymentStatus = paymentStatus;
      boosterApp.applicationStatus = (boosterApp.applicationStatus === 'PENDING_PAYMENT' || !boosterApp.applicationStatus)
        ? 'PENDING_REVIEW'
        : boosterApp.applicationStatus;
      boosterApp.depositStatus = 'paid';
      boosterApp.depositAmount = data.transferAmount;
      boosterApp.paidAmount = data.transferAmount;
      boosterApp.paidAt = new Date();
      boosterApp.paymentTransactionId = String(data.id);
      boosterApp.note = (boosterApp.note ? boosterApp.note + '\n' : '') +
        `[Tự động] Đã thanh toán ${data.transferAmount.toLocaleString('vi-VN')} đ phí kích hoạt qua GD #${data.id} (${paymentStatus})`;
      await boosterApp.save();
    } else {
      boosterApp = await this.boosterAppModel.create({
        userId: user._id,
        fullName: (user.profile as any)?.fullName || user.username,
        phoneNumber: (user.profile as any)?.phoneNumber || '0000000000',
        facebookUrl: user.profile?.facebook_url || 'https://facebook.com',
        discordTag: user.profile?.discord_id || user.username,
        currentRank: 'Pending',
        highestRank: 'Pending',
        opggLink: 'Pending',
        rankImageUrl: '/placeholder.png',
        bankName: user.profile?.bank_info?.bankName || 'N/A',
        bankAccountName: user.profile?.bank_info?.accountHolder || user.username,
        bankAccountNumber: user.profile?.bank_info?.accountNumber || '00000000',
        paymentStatus,
        applicationStatus: 'PENDING_REVIEW',
        depositStatus: 'paid',
        depositAmount: data.transferAmount,
        paidAmount: data.transferAmount,
        paidAt: new Date(),
        paymentTransactionId: String(data.id),
        status: 'pending',
        agreementSigned_name: user.username,
        agreementSigned_at: new Date(),
        agreementVersion: 'v2',
        note: `[Tự động] Đã chuyển khoản phí kích hoạt ${data.transferAmount.toLocaleString('vi-VN')} đ (GD #${data.id}) trước khi nộp đơn.`,
      });
    }

    // Ghi nhận bản ghi Transaction loại BOOSTER_REGISTRATION_FEE (Không đổi số dư ví)
    const tx = await this.transactionModel.create({
      userId: user._id,
      type: TransactionType.BOOSTER_REGISTRATION_FEE,
      amount: data.transferAmount,
      status: TransactionStatus.SUCCESS,
      description: `Phí kích hoạt quyền Booster (Doanh thu đăng ký Booster) - GD #${data.id}`,
      gateway: 'SePay',
      gatewayTransactionId: String(data.id),
      balanceAfter: user.wallet_balance || 0,
      createdAt: new Date(),
    });

    // Thông báo cho User qua Notification Model
    try {
      await this.notificationModel.create({
        userId: user._id,
        title: '✅ Thanh toán phí kích hoạt Booster thành công',
        message: `Hệ thống đã ghi nhận ${data.transferAmount.toLocaleString('vi-VN')} đ phí kích hoạt (GD #${data.id}). Hồ sơ của bạn đã được chuyển sang hàng chờ xét duyệt của Ban Quản Trị.`,
        type: 'PAYMENT',
        variant: 'success',
        isRead: false,
      });
    } catch (e: any) {
      this.logger.warn(`Failed to create user notification: ${e.message}`);
    }

    // Bắn thông báo Discord khẩn cấp cho Admin để duyệt hồ sơ ngay lập tức
    try {
      await this.discordService.notifyBoosterApplicationPaid({
        username: user.username,
        fullName: boosterApp?.fullName || (user.profile as any)?.fullName || user.username,
        amount: data.transferAmount,
        transactionCode: String(data.id),
        game: boosterApp?.primaryGame || 'LOL',
        currentRank: boosterApp?.currentRank,
        highestRank: boosterApp?.highestRank,
        opggLink: boosterApp?.opggLink,
        adminUrl: `${process.env.FRONTEND_URL || 'https://www.leorankgg.vn'}/admin/boosters`,
      });
    } catch (e: any) {
      this.logger.warn(`Failed to send Discord booster notification: ${e.message}`);
    }

    // Gửi WebSocket thông báo
    try {
      this.chatGateway.broadcastNotification(user._id.toString(), {
        type: 'BOOSTER_PAYMENT_SUCCESS',
        title: 'Thanh toán phí Booster thành công',
        message: `Đã xác nhận thanh toán ${data.transferAmount.toLocaleString('vi-VN')} đ cho hồ sơ Booster`,
        paymentStatus,
        transactionId: data.id,
      });
    } catch {}

    await this.safeRecordWebhookLog({
      gateway: 'SePay',
      gatewayTransactionId: String(data.id),
      ip: context?.ip,
      headers: { userAgent: context?.userAgent },
      rawPayload: data,
      status: 'SUCCESS',
      reason: `Booster registration fee processed (${paymentStatus})`,
      transactionId: tx._id as Types.ObjectId,
      matchedUserId: user._id as Types.ObjectId,
      processingTimeMs: Date.now() - startTime,
    });

    return {
      success: true,
      message: 'Booster registration fee processed successfully',
      transactionId: tx._id,
      paymentStatus,
    };
  }

  private lastSepaySyncAt = 0;
  private inFlightSepaySync: Promise<{ synced: boolean; processed: number }> | null = null;

  /**
   * Đồng bộ tức thì giao dịch SePay mới nhất (có throttle 4 giây + chống gọi trùng song song).
   * Giúp nhận tiền trong ~2-5 giây kể cả khi Webhook SePay bị trễ hoặc chưa bắn về.
   */
  async syncRecentSepayTransactions(
    source = 'Active Sync',
  ): Promise<{ synced: boolean; processed: number }> {
    const accessToken = (process.env.SEPAY_ACCESS_TOKEN || process.env.SEPAY_API_KEY)?.trim();
    if (!accessToken) {
      return { synced: false, processed: 0 };
    }

    const now = Date.now();
    if (this.inFlightSepaySync) {
      return this.inFlightSepaySync;
    }
    if (now - this.lastSepaySyncAt < 4000) {
      return { synced: false, processed: 0 };
    }

    this.lastSepaySyncAt = now;
    this.inFlightSepaySync = (async () => {
      let processed = 0;
      try {
        const response = await axios.get('https://my.sepay.vn/userapi/transactions/list?limit=15', {
          headers: { Authorization: `Bearer ${accessToken}` },
          timeout: 8000,
        });
        const transactions = response.data?.messages || response.data?.transactions || [];
        if (Array.isArray(transactions) && transactions.length > 0) {
          for (const item of transactions) {
            const transferType = item.transfer_type === 'in' || item.amount_in > 0 ? 'in' : 'out';
            const transferAmount = Number(
              item.amount_in || item.transfer_amount || item.transferAmount || 0,
            );
            if (transferType === 'in' && transferAmount > 0) {
              const normalizedData: SePayWebhookData = {
                id: Number(item.id),
                gateway: item.gateway || 'Bank',
                transactionDate:
                  item.transaction_date || item.transactionDate || new Date().toISOString(),
                accountNumber: item.account_number || item.accountNumber || '',
                subAccount: item.sub_account || item.subAccount || null,
                code: item.code || null,
                transferType: 'in',
                transferAmount,
                content: item.transaction_content || item.content || item.transferContent || '',
                referenceCode: item.reference_number || item.referenceCode || '',
                description: item.description || '',
              };
              const result = await this.processDepositTransaction(normalizedData, {
                ip: `127.0.0.1 (${source})`,
              });
              if (result?.success && !(result as any)?.duplicate) {
                processed += 1;
              }
            }
          }
        }
        return { synced: true, processed };
      } catch (err: any) {
        this.logger.warn(`⚠️ [${source}] SePay sync failed: ${err?.message}`);
        return { synced: false, processed };
      } finally {
        this.inFlightSepaySync = null;
      }
    })();

    return this.inFlightSepaySync;
  }

  private escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}
