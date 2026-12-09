import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { JwtService } from '@nestjs/jwt';

import { IUser, UserRole } from '../../../database/schemas/User';
import { IBoosterProfile } from '../../../database/schemas/BoosterProfile';
import { IBoosterApplication } from '../../../database/schemas/BoosterApplication';
import { IOrder, OrderStatus } from '../../../database/schemas/Order';
import { ITransaction, TransactionType, TransactionStatus } from '../../../database/schemas/Transaction';
import { DEFAULT_AOV_STAR_RATES } from '../../../common/aov.config';
import { NotificationsService } from '../../notifications/notifications.service';
import { ChatGateway } from '../../chat/chat.gateway';
import { DEFAULT_SERVICE_SETTINGS } from './booster-constants';

@Injectable()
export class BoosterOnboardingService {
  constructor(
    @InjectModel('User') private userModel: Model<IUser>,
    @InjectModel('BoosterProfile') private boosterProfileModel: Model<IBoosterProfile>,
    @InjectModel('BoosterApplication') private boosterAppModel: Model<IBoosterApplication>,
    @InjectModel('Order') private orderModel: Model<IOrder>,
    @InjectModel('Transaction') private transactionModel: Model<ITransaction>,
    private jwtService: JwtService,
    private notificationsService: NotificationsService,
    private chatGateway: ChatGateway,
  ) {}

  async becomeBooster(userId: string, body: any) {
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new NotFoundException('Không tìm thấy tài khoản người dùng');
    }

    if (user.role === UserRole.BOOSTER) {
      return {
        success: true,
        message: 'Bạn đã là Booster của LeoRank!',
        role: user.role,
      };
    }

    // Nâng cấp role lên BOOSTER
    user.role = UserRole.BOOSTER;
    user.booster_info = {
      bio: body.bio || user.booster_info?.bio || 'Booster cày thuê uy tín',
      ingame_name: body.ingameName || user.username,
      main_games: body.mainGames && body.mainGames.length > 0 ? body.mainGames : ['lol'],
      rating: 0,
      completed_orders: 0,
      isReady: true,
      service_settings: user.booster_info?.service_settings || DEFAULT_SERVICE_SETTINGS,
    };

    await user.save();

    await this.boosterProfileModel.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          userId: user._id,
          fullName: body.fullName || user.username,
          bio: body.bio || 'Booster cày thuê uy tín',
          isReady: true,
        },
      },
      { upsert: true },
    );

    const payload = {
      userId: user._id,
      username: user.username,
      email: user.email,
      role: UserRole.BOOSTER,
      isEmailVerified: user.isEmailVerified,
    };
    const token = this.jwtService.sign(payload);

    return {
      success: true,
      message: 'Chúc mừng bạn đã trở thành Booster của LeoRank!',
      token,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        wallet_balance: user.wallet_balance,
        profile: user.profile,
        booster_info: user.booster_info,
      },
    };
  }

  private async getPaymentCodeForUser(userId: string): Promise<string> {
    const user = await this.userModel.findById(userId);
    const cleanUsername = (user?.username || 'BOOSTER').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    return `BAPLY${cleanUsername}`;
  }

  async getMyApplication(userId: string) {
    let application = await this.boosterAppModel
      .findOne({ userId })
      .sort({ createdAt: -1 });

    const expectedPaymentCode = await this.getPaymentCodeForUser(userId);

    if (application && application.paymentCode !== expectedPaymentCode) {
      application.paymentCode = expectedPaymentCode;
      await application.save();
    }

    return { 
      success: true, 
      application: application ? application.toObject() : null,
      paymentCode: expectedPaymentCode,
    };
  }

  async getPaymentStatus(userId: string) {
    const app = await this.boosterAppModel.findOne({ userId });
    const expectedPaymentCode = await this.getPaymentCodeForUser(userId);
    if (!app) {
      return { 
        success: false, 
        message: 'Chưa có hồ sơ ứng tuyển',
        paymentCode: expectedPaymentCode,
      };
    }

    const isPaid = app.paymentStatus === 'PAID' || app.depositStatus === 'paid';
    return {
      success: true,
      isPaid,
      paymentStatus: app.paymentStatus || (isPaid ? 'PAID' : 'UNPAID'),
      applicationStatus: app.applicationStatus || (isPaid ? 'PENDING_REVIEW' : 'PENDING_PAYMENT'),
      status: app.status,
      paymentCode: app.paymentCode || expectedPaymentCode,
      paidAmount: app.paidAmount || (isPaid ? (app.depositAmount || 50000) : 0),
      requiredAmount: app.depositAmount || 50000,
      paidAt: app.paidAt,
      expiresAt: app.expiresAt,
    };
  }

  async apply(userId: string, body: any) {
    const paymentCode = await this.getPaymentCodeForUser(userId);
    let existing = await this.boosterAppModel.findOne({ userId });
    if (existing) {
      if (existing.status === 'approved') {
        throw new BadRequestException('Tài khoản của bạn đã được phê duyệt làm Booster chính thức rồi');
      }

      // Cập nhật lại thông tin hồ sơ (kể cả khi trước đó bị rejected hoặc đang pending)
      // Whitelist các trường được phép sửa từ client
      existing.fullName = body.fullName || existing.fullName;
      existing.phoneNumber = body.phoneNumber || existing.phoneNumber;
      existing.facebookUrl = body.facebookUrl || existing.facebookUrl;
      existing.discordTag = body.discordTag || existing.discordTag;
      existing.primaryGame = body.primaryGame || existing.primaryGame;
      existing.customGameName = body.customGameName || existing.customGameName;
      existing.currentRank = body.currentRank || existing.currentRank;
      existing.highestRank = body.highestRank || existing.highestRank;
      existing.opggLink = body.opggLink || existing.opggLink;
      if (body.rankImageUrl) existing.rankImageUrl = body.rankImageUrl;
      if (body.billImageUrl) existing.billImageUrl = body.billImageUrl;
      if (body.contractUrl) existing.contractUrl = body.contractUrl;
      existing.bankName = body.bankName || existing.bankName;
      existing.bankAccountName = body.bankAccountName || existing.bankAccountName;
      existing.bankAccountNumber = body.bankAccountNumber || existing.bankAccountNumber;
      existing.agreementSigned_name = body.agreementSigned_name || existing.agreementSigned_name;
      existing.agreementSigned_at = new Date();
      existing.status = 'pending';
      existing.reviewedAt = undefined;
      existing.reviewedBy = undefined;

      // Bảo toàn trạng thái thanh toán nếu đã đóng phí
      const isAlreadyPaid = existing.paymentStatus === 'PAID' || existing.depositStatus === 'paid';
      if (isAlreadyPaid) {
        existing.paymentStatus = 'PAID';
        existing.depositStatus = 'paid';
        existing.applicationStatus = 'PENDING_REVIEW';
      } else {
        existing.paymentStatus = 'UNPAID';
        existing.depositStatus = 'unpaid';
        existing.applicationStatus = 'PENDING_PAYMENT';
        existing.expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48 giờ
      }

      existing.paymentCode = paymentCode;
      existing.note = (existing.note ? existing.note + '\n' : '') + `[${new Date().toLocaleDateString('vi-VN')}] Ứng viên nộp/cập nhật lại hồ sơ.`;
      await existing.save();

      return {
        success: true,
        isPaid: isAlreadyPaid,
        paymentStatus: existing.paymentStatus,
        applicationStatus: existing.applicationStatus,
        paymentCode: existing.paymentCode,
        requiredAmount: existing.depositAmount || 50000,
        message: isAlreadyPaid
          ? 'Hồ sơ ứng tuyển của bạn đã được nộp thành công! Vui lòng chờ Admin duyệt.'
          : 'Hồ sơ đã được lưu tạm. Vui lòng thanh toán phí kích hoạt để chuyển hồ sơ sang hàng chờ xét duyệt.',
      };
    }

    // Tạo mới hồ sơ
    const application = new this.boosterAppModel({
      userId,
      fullName: body.fullName,
      phoneNumber: body.phoneNumber,
      facebookUrl: body.facebookUrl,
      discordTag: body.discordTag,
      primaryGame: body.primaryGame || 'LOL',
      customGameName: body.customGameName,
      currentRank: body.currentRank,
      highestRank: body.highestRank,
      opggLink: body.opggLink,
      rankImageUrl: body.rankImageUrl,
      billImageUrl: body.billImageUrl,
      contractUrl: body.contractUrl,
      bankName: body.bankName,
      bankAccountName: body.bankAccountName,
      bankAccountNumber: body.bankAccountNumber,
      agreementSigned_name: body.agreementSigned_name,
      agreementSigned_at: new Date(),
      status: 'pending',
      paymentCode,
      depositAmount: 50000,
      paymentStatus: 'UNPAID',
      depositStatus: 'unpaid',
      applicationStatus: 'PENDING_PAYMENT',
      expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
    });
    await application.save();

    return { 
      success: true, 
      isPaid: false,
      paymentStatus: 'UNPAID',
      applicationStatus: 'PENDING_PAYMENT',
      paymentCode,
      requiredAmount: 50000,
      message: 'Nộp đơn ứng tuyển thành công. Vui lòng chuyển khoản phí kích hoạt theo mã chuyển khoản để hoàn tất.' 
    };
  }

  async resign(userId: string) {
    const activeOrders = await this.orderModel.countDocuments({
      boosterId: new Types.ObjectId(userId),
      status: { $in: [OrderStatus.APPROVED, OrderStatus.IN_PROGRESS] },
    });

    if (activeOrders > 0) {
      throw new BadRequestException(`Bạn còn ${activeOrders} đơn hàng đang thực hiện. Không thể từ chức!`);
    }

    await this.userModel.findByIdAndUpdate(userId, { role: UserRole.CUSTOMER });
    await this.boosterAppModel.updateMany({ userId }, { status: 'resigned' });

    return { success: true, message: 'Đã từ chức Booster thành công' };
  }
}
