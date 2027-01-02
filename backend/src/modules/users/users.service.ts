import { Injectable, NotFoundException, BadRequestException, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import axios from 'axios';

import { IUser } from '../../database/schemas/User';
import { IBoosterProfile } from '../../database/schemas/BoosterProfile';
import { EventBudgetService } from '../../common/event-budget.service';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel('User') private userModel: Model<IUser>,
    @InjectModel('BoosterProfile') private boosterProfileModel: Model<IBoosterProfile>,
    @InjectModel('Order') private orderModel: Model<any>,
    @InjectModel('BoosterService') private boosterServiceModel: Model<any>,
    @Optional() @InjectModel('RefundTransaction') private refundTransactionModel: Model<any>,
    private readonly eventBudgetService: EventBudgetService,
  ) {}

  async getProfile(userId: string) {
    const user = await this.userModel.findById(userId).select('-password_hash');
    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    const userObj: any = user.toObject();
    userObj.listEventJoined = Array.isArray(userObj.listEventJoined)
      ? userObj.listEventJoined
      : [];
    if (user.role === 'BOOSTER') {
      const boosterProfile = await this.boosterProfileModel.findOne({ userId: user._id });
      if (boosterProfile) {
        userObj.booster_profile = boosterProfile;
        if (!userObj.booster_info) userObj.booster_info = {};
        if (boosterProfile.currentRank && (!userObj.booster_info.currentRank || userObj.booster_info.currentRank === 'N/A')) {
          userObj.booster_info.currentRank = boosterProfile.currentRank;
        }
        if (boosterProfile.highestRank && (!userObj.booster_info.highestRank || userObj.booster_info.highestRank === 'N/A')) {
          userObj.booster_info.highestRank = boosterProfile.highestRank;
        }
      }
    } else if (user.role === 'CUSTOMER') {
      // VIP Tier xác định theo VIP Pass đã mua HOẶC Tổng điểm tích luỹ lịch sử (total_points_earned)
      // TUYỆT ĐỐI không bị hạ cấp khi khách dùng điểm khả dụng đổi quà!
      let vipTierName = 'Thành Viên';
      if (user.vip_info?.is_vip && user.vip_info?.package_type) {
        vipTierName = user.vip_info.package_type;
      } else {
        const totalEarned = user.total_points_earned || 0;
        if (totalEarned >= 5000) {
          vipTierName = 'VIP Kim Cương';
        } else if (totalEarned >= 2000) {
          vipTierName = 'VIP Vàng';
        } else if (totalEarned >= 500) {
          vipTierName = 'VIP Bạc';
        }
      }
      userObj.vip_tier = vipTierName;
      if (!userObj.vip_info) {
        userObj.vip_info = {
          is_vip: vipTierName !== 'Thành Viên',
          package_type: vipTierName,
        };
      } else if (!userObj.vip_info.package_type) {
        userObj.vip_info.package_type = vipTierName;
        userObj.vip_info.is_vip = vipTierName !== 'Thành Viên';
      }
    }
    return userObj;
  }

  async updateProfile(
    userId: string,
    data: { username?: string; avatar?: string; bio?: string; booster_info?: { bio?: string } },
  ) {
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    if (data.username && data.username !== user.username) {
      const existing = await this.userModel.findOne({ username: data.username });
      if (existing) {
        throw new BadRequestException('Tên người dùng đã được sử dụng');
      }
      user.username = data.username;
    }

    if (!user.profile) {
      user.profile = {};
    }

    if (data.avatar !== undefined) {
      user.profile.avatar = data.avatar;
    }

    const bio = data.bio !== undefined ? data.bio : data.booster_info?.bio;
    if (bio !== undefined) {
      if (!user.booster_info) {
        user.booster_info = {};
      }
      user.booster_info.bio = bio;
      user.markModified('booster_info');
    }
    if (user.profile) {
      user.markModified('profile');
    }

    await user.save();

    if (bio !== undefined) {
      await this.userModel.collection.updateOne(
        { _id: user._id },
        { $set: { 'booster_info.bio': bio } },
      );
    }

    if (user.role === 'BOOSTER' && bio !== undefined) {
      await this.boosterProfileModel.findOneAndUpdate(
        { userId: user._id },
        { $set: { bio: bio } },
        { upsert: true, new: true },
      );
    }

    const updatedProfile = await this.getProfile(userId);
    return {
      success: true,
      message: 'Cập nhật hồ sơ thành công',
      user: updatedProfile.user || updatedProfile,
      ...updatedProfile,
    };
  }

  async updateBoosterProfile(
    userId: string,
    data: { bio?: string; displayName?: string; games?: any[]; currentRank?: string; highestRank?: string },
  ) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');

    if (!user.booster_info) user.booster_info = {};
    if (data.bio !== undefined) user.booster_info.bio = data.bio;

    // Cho phép thay đổi trực tiếp currentRank & highestRank tổng
    if (data.currentRank !== undefined) user.booster_info.currentRank = data.currentRank;
    if (data.highestRank !== undefined) user.booster_info.highestRank = data.highestRank;

    let boosterProfile = await this.boosterProfileModel.findOne({ userId: user._id });
    if (!boosterProfile) {
      boosterProfile = new this.boosterProfileModel({
        userId: user._id,
        displayName: data.displayName || user.username,
        avatar: user.profile?.avatar,
        bio: data.bio || '',
        games: data.games || [],
        currentRank: user.booster_info.currentRank,
        highestRank: user.booster_info.highestRank,
      });
    } else {
      if (data.bio !== undefined) boosterProfile.bio = data.bio;
      if (data.displayName !== undefined) boosterProfile.displayName = data.displayName;
      if (data.games !== undefined) boosterProfile.games = data.games;
      if (user.booster_info.currentRank !== undefined) boosterProfile.currentRank = user.booster_info.currentRank;
      if (user.booster_info.highestRank !== undefined) boosterProfile.highestRank = user.booster_info.highestRank;
    }

    // Tự động sync rank game chính vào booster_info nếu chưa truyền cụ thể
    if (data.games && data.games.length > 0) {
      const activeGame = data.games.find((g: any) => g.ranks && g.ranks.length > 0 && g.ranks.some((r: any) => r && r !== 'N/A' && r.trim() !== '')) || data.games[0];
      if (activeGame && activeGame.ranks && activeGame.ranks.length > 0) {
        if (!data.highestRank && activeGame.ranks[0] && activeGame.ranks[0] !== 'N/A') {
          user.booster_info.highestRank = activeGame.ranks[0];
          boosterProfile.highestRank = activeGame.ranks[0];
        }
        if (!data.currentRank && activeGame.ranks[1] && activeGame.ranks[1] !== 'N/A') {
          user.booster_info.currentRank = activeGame.ranks[1];
          boosterProfile.currentRank = activeGame.ranks[1];
        } else if (!data.currentRank && activeGame.ranks[0] && activeGame.ranks[0] !== 'N/A') {
          user.booster_info.currentRank = activeGame.ranks[0];
          boosterProfile.currentRank = activeGame.ranks[0];
        }
      }
    }

    user.markModified('booster_info');
    await user.save();

    // Cập nhật an toàn vào MongoDB collection (chỉ cập nhật booster_info cha để tránh lỗi xung đột path con của MongoDB)
    await this.userModel.collection.updateOne(
      { _id: user._id },
      {
        $set: {
          booster_info: user.booster_info,
        },
      },
    );

    await boosterProfile.save();

    return {
      success: true,
      message: 'Cập nhật thông tin Booster thành công',
      booster_info: user.booster_info,
      booster_profile: boosterProfile,
    };
  }

  async updateBankInfo(userId: string, bankInfo: { bankName: string; accountNumber: string; accountHolder: string }) {
    const cleanBank = String(bankInfo?.bankName || '').trim();
    const cleanAccNo = String(bankInfo?.accountNumber || '').trim();
    const cleanHolder = String(bankInfo?.accountHolder || '').trim().toUpperCase();
    if (!cleanBank || !cleanAccNo || !cleanHolder) {
      throw new BadRequestException(
        'Vui lòng chọn Ngân hàng, nhập đầy đủ Số tài khoản và Tên chủ tài khoản!',
      );
    }

    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    const normalizedBank = {
      bankName: cleanBank,
      accountNumber: cleanAccNo,
      accountHolder: cleanHolder,
    };
    user.profile.bank_info = normalizedBank;
    await user.save();

    // Tự động đồng bộ STK mới vào các yêu cầu hoàn tiền đang chờ khách cung cấp STK
    if (
      this.refundTransactionModel &&
      bankInfo?.bankName?.trim() &&
      bankInfo?.accountNumber?.trim() &&
      bankInfo?.accountHolder?.trim()
    ) {
      await this.refundTransactionModel.updateMany(
        {
          customerId: new Types.ObjectId(userId),
          status: { $in: ['PENDING', 'PROCESSING'] },
          $or: [
            { 'customerBankInfo.bankName': 'Chờ khách cung cấp' },
            { 'customerBankInfo.bankName': 'Chưa có tên NH' },
            { 'customerBankInfo.bankName': '' },
            { 'customerBankInfo.accountNumber': 'Chờ khách cung cấp' },
            { 'customerBankInfo.accountNumber': { $exists: false } },
            { 'customerBankInfo.accountHolder': 'Chờ khách cung cấp' },
          ],
        },
        {
          $set: {
            customerBankInfo: {
              bankName: bankInfo.bankName.trim(),
              accountNumber: bankInfo.accountNumber.trim(),
              accountHolder: bankInfo.accountHolder.trim(),
            },
          },
        },
      );
    }

    return { success: true, bank_info: user.profile.bank_info };
  }

  async toggleBookmark(userId: string, boosterId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');

    const bookmarks: any = (user as any).bookmarks || [];
    const index = bookmarks.findIndex((b: any) => b.toString() === boosterId);

    if (index > -1) {
      bookmarks.splice(index, 1);
    } else {
      bookmarks.push(boosterId);
    }
    (user as any).bookmarks = bookmarks;
    await user.save();
    return { success: true, bookmarks };
  }

  async getBookmarks(userId: string) {
    const user = await this.userModel.findById(userId).populate({
      path: 'bookmarks',
      select: 'username avatar profile booster_info role isBanned',
    });
    const rawBookmarks = (user as any)?.bookmarks || [];
    const boosterUserIds = rawBookmarks.map((b: any) => b._id).filter(Boolean);

    let profileMap = new Map<string, any>();
    if (boosterUserIds.length > 0) {
      const profiles = await this.boosterProfileModel.find({ userId: { $in: boosterUserIds } }).lean();
      for (const p of profiles) {
        profileMap.set(p.userId.toString(), p);
      }
    }

    const bookmarks = rawBookmarks.map((b: any) => {
      const bObj = b.toObject ? b.toObject() : b;
      const p = profileMap.get(bObj._id.toString());
      return {
        ...bObj,
        displayName: p?.displayName || bObj.profile?.displayName || bObj.username,
        avatar: bObj.profile?.avatar || bObj.avatar || p?.avatar || '',
        rating: p?.rating || bObj.booster_info?.rating || 0,
        completedOrders: p?.completedOrders || bObj.booster_info?.completed_orders || 0,
        bio: p?.bio || bObj.booster_info?.bio || '',
        games: p?.games || [],
      };
    });

    return {
      success: true,
      bookmarks,
    };
  }

  async getJoinedEvents(userId: string) {
    const user = await this.userModel
      .findById(userId)
      .select('listEventJoined')
      .lean();
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');

    const listEventJoined = Array.isArray((user as any).listEventJoined)
      ? (user as any).listEventJoined
      : [];

    return {
      success: true,
      listEventJoined,
    };
  }

  async joinEvent(userId: string, eventId: string) {
    const cleanEventId = (eventId || '').trim();
    if (!cleanEventId) {
      throw new BadRequestException('Thiếu mã sự kiện cần tham gia');
    }

    const existingUser = await this.userModel
      .findById(userId)
      .select('listEventJoined')
      .lean();
    if (!existingUser) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    const currentJoined: string[] = Array.isArray((existingUser as any).listEventJoined)
      ? (existingUser as any).listEventJoined
      : [];
    const alreadyJoined = currentJoined.includes(cleanEventId);

    // Kiểm tra sự kiện còn hoạt động & còn ngân sách tài trợ hệ thống trước khi ghi nhận tham gia
    let budgetRemaining: number | undefined;
    if (!alreadyJoined) {
      const check = await this.eventBudgetService.validateEventForJoin(cleanEventId);
      budgetRemaining = check.budgetRemaining;
    }

    const updatedUser = await this.userModel
      .findByIdAndUpdate(
        userId,
        { $addToSet: { listEventJoined: cleanEventId } },
        { new: true },
      )
      .select('listEventJoined')
      .lean();

    const listEventJoined: string[] = Array.isArray((updatedUser as any)?.listEventJoined)
      ? (updatedUser as any).listEventJoined
      : currentJoined;

    return {
      success: true,
      joined: true,
      alreadyJoined,
      eventId: cleanEventId,
      listEventJoined,
      budgetRemaining,
      message: alreadyJoined
        ? 'Bạn đã tham gia sự kiện này rồi'
        : 'Tham gia sự kiện thành công! Ưu đãi sẽ tự động trích từ ngân sách hệ thống khi bạn phát sinh giao dịch đủ điều kiện.',
    };
  }

  async sendFeedback(userId: string | null, feedback: { type: string; content: string; imageUrl?: string }) {
    const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
    if (!webhookUrl) return { success: true };

    let userText = 'Ẩn danh';
    if (userId) {
      const user = await this.userModel.findById(userId);
      if (user) userText = `${user.username} (${user.email})`;
    }

    const payload = {
      embeds: [
        {
          title: `📣 Phản hồi mới [${feedback.type}]`,
          color: feedback.type === 'BUG' ? 0xff0000 : 0x00ff00,
          fields: [
            { name: 'Người gửi', value: userText, inline: true },
            { name: 'Loại', value: feedback.type, inline: true },
            { name: 'Nội dung', value: feedback.content },
          ],
          image: feedback.imageUrl ? { url: feedback.imageUrl } : undefined,
          timestamp: new Date().toISOString(),
        },
      ],
    };

    try {
      await axios.post(webhookUrl, payload);
    } catch (e) {
      // Ignore webhook failure
    }
    return { success: true, message: 'Cảm ơn bạn đã đóng góp phản hồi!' };
  }

  async deleteAccount(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new NotFoundException('Không tìm thấy tài khoản người dùng');
    }

    if (user.role === 'ADMIN') {
      throw new BadRequestException('Không thể xóa tài khoản Quản trị viên tối cao');
    }

    // Kiểm tra đơn hàng đang thực hiện
    const activeOrders = await this.orderModel.countDocuments({
      $or: [
        { customerId: user._id },
        { boosterId: user._id },
      ],
      status: { $in: ['IN_PROGRESS', 'PENDING_PAYMENT', 'DISPUTED'] },
    });

    if (activeOrders > 0) {
      throw new BadRequestException('Bạn đang có đơn hàng đang tiến hành hoặc đang khiếu nại. Không thể xóa tài khoản lúc này.');
    }

    // Dọn dẹp dữ liệu của Booster nếu có
    if (user.role === 'BOOSTER') {
      await this.boosterProfileModel.deleteOne({ userId: user._id });
      await this.boosterServiceModel.deleteMany({ boosterId: user._id });
    }

    // Xóa tài khoản vĩnh viễn
    await this.userModel.findByIdAndDelete(userId);

    return {
      success: true,
      message: 'Tài khoản của bạn đã được xóa vĩnh viễn khỏi hệ thống.',
    };
  }
}

