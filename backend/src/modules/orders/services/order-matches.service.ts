import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import { Model, Types, Connection } from 'mongoose';

import { IOrder, OrderStatus, SettlementStatus, IOrderSnapshot } from '../../../database/schemas/Order';
import { IUser, UserRole } from '../../../database/schemas/User';
import {
  ITransaction,
  TransactionType,
  TransactionStatus,
} from '../../../database/schemas/Transaction';
import { MailService } from '../../../common/mail.service';
import { DiscordService } from '../../../common/discord.service';
import { PricingEngineService } from '../../pricing/pricing-engine.service';
import { LoyaltyService } from '../../loyalty/loyalty.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { ChatGateway } from '../../chat/chat.gateway';
import { IBoosterProfile } from '../../../database/schemas/BoosterProfile';
import {
  AOV_RANK_LADDER,
  matchAovLadderIndex,
  calculateAovStarDifferencePricing,
  isAovRankExceeded,
} from '../../../common/aov.config';

@Injectable()
export class OrderMatchesService {
  private readonly logger = new Logger(OrderMatchesService.name);

  constructor(
    @InjectModel('Order') private orderModel: Model<IOrder>,
    @InjectModel('User') private userModel: Model<IUser>,
    @InjectModel('Transaction') private transactionModel: Model<ITransaction>,
    @InjectModel('BoosterProfile') private boosterProfileModel: Model<IBoosterProfile>,
    @InjectConnection() private readonly connection: Connection,
    private mailService: MailService,
    private pricingEngine: PricingEngineService,
    private loyaltyService: LoyaltyService,
    private notificationsService: NotificationsService,
    private chatGateway: ChatGateway,
    private discordService: DiscordService,
  ) {}

  async updateOrderDetails(
    orderId: string,
    userId: string,
    updateData: any,
    userRole?: string,
  ) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const isCustomer = String(order.customerId) === String(userId);
    const isBooster = order.boosterId && String(order.boosterId) === String(userId);
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;

    if (!isCustomer && !isBooster && !isAdmin) {
      throw new ForbiddenException('Bạn không có quyền cập nhật chi tiết đơn hàng này');
    }

    const currentDetails = order.details || {};

    // BẢO VỆ TÊN INGAME: Nếu là Booster và đơn đã có Ingame, Booster KHÔNG ĐƯỢC PHÉP đổi sang account khác
    if (isBooster && !isAdmin && !isCustomer) {
      const existingIngame = (currentDetails.ingame_name || '').trim().toLowerCase();
      const newIngame = (updateData.ingame_name || '').trim().toLowerCase();
      if (existingIngame && newIngame && existingIngame !== newIngame) {
        throw new ForbiddenException('Booster không được phép thay đổi tên Ingame đã đăng ký của khách hàng');
      }
    }

    // Bảo toàn mốc khởi điểm ban đầu
    const preservedStartRank = currentDetails.start_rank || order.snapshot?.initialState?.rankLabel || currentDetails.current_rank;

    order.details = {
      ...currentDetails,
      ...updateData,
      ...(preservedStartRank ? { start_rank: preservedStartRank } : {}),
    };
    order.markModified('details');

    // Đồng bộ sang order.options nếu có chỉnh sửa tùy chọn mở rộng (roles, champions, schedule)
    if (updateData.options) {
      order.options = {
        ...(order.options || {}),
        ...updateData.options,
      };
      order.markModified('options');
    }
    if (
      updateData.roles ||
      updateData.selectedRoles ||
      updateData.champions ||
      updateData.selectedChampions ||
      updateData.scheduleDetails
    ) {
      if (!order.options) order.options = {};
      if (updateData.roles || updateData.selectedRoles) {
        order.options.roles = updateData.roles || updateData.selectedRoles;
        order.options.selectedRoles = updateData.selectedRoles || updateData.roles;
        if (updateData.rolesDisplay) order.options.rolesDisplay = updateData.rolesDisplay;
      }
      if (updateData.champions || updateData.selectedChampions) {
        order.options.champions = updateData.champions || updateData.selectedChampions;
        order.options.selectedChampions = updateData.selectedChampions || updateData.champions;
      }
      if (updateData.scheduleDetails) {
        order.options.scheduleDetails = updateData.scheduleDetails;
      }
      order.markModified('options');
    }

    await order.save();

    return {
      success: true,
      details: order.details,
      order,
    };
  }

  async addOrderMatch(orderId: string, userId: string, body: any, userRole?: string) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const isBooster = order.boosterId && String(order.boosterId) === String(userId);
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    if (!isBooster && !isAdmin) {
      throw new ForbiddenException('Chỉ Booster phụ trách hoặc Quản trị viên mới được thêm trận đấu');
    }

    const isLevelingService = order.serviceType === 'LEVELING' || Boolean(order.details?.is_leveling);
    const orderQueue = (order.details?.queue_type || order.details?.queueType || 'SOLO_DUO').toUpperCase();
    const isSoloDuo = !isLevelingService && ['SOLO', 'SOLO_DUO', 'RANKED_SOLO_5X5', 'RANK_SOLO'].includes(orderQueue);
    const isFlex = !isLevelingService && ['FLEX', 'RANKED_FLEX_SR', 'RANK_FLEX'].includes(orderQueue);

    if (!isLevelingService && body.detail?.info?.queueId) {
      const qId = Number(body.detail.info.queueId);
      if (isSoloDuo && qId !== 420) {
        throw new BadRequestException('Vui lòng điền đúng ID trận đấu thuộc Chế độ Đơn / Đôi (Trận đấu này thuộc Chế độ Linh hoạt hoặc Đấu thường)');
      }
      if (isFlex && qId !== 440) {
        throw new BadRequestException('Vui lòng điền đúng ID trận đấu thuộc Chế độ Linh hoạt (Trận đấu này không phải Chế độ Linh hoạt)');
      }
    }

    if (!Array.isArray(order.match_history)) {
      order.match_history = [];
    }

    const orderGameCode = (order.details?.game || order.snapshot?.gameCode || '').toUpperCase();
    const pointUnit = orderGameCode.includes('VAL') ? 'RR' : 'LP';
    const incomingResult = String(body.result || 'WIN').toUpperCase();
    const incomingLpChange = Number(body.lp_change) || 0;

    if (incomingResult === 'WIN' && incomingLpChange < 0) {
      throw new BadRequestException(
        `Trận đấu Thắng (WIN) không thể có giá trị ${pointUnit} âm (${incomingLpChange} ${pointUnit})!`,
      );
    }

    const incomingRiotId = String(
      body.riotMatchId || body.detail?.metadata?.matchid || body.detail?.metadata?.matchId || '',
    ).trim();

    if (incomingRiotId) {
      const isDuplicate = order.match_history.some((m: any) => {
        const ids = [
          m?.riotMatchId,
          m?.matchId,
          m?.detail?.metadata?.matchid,
          m?.detail?.metadata?.matchId,
        ]
          .filter(Boolean)
          .map((v: any) => String(v).trim());
        return ids.includes(incomingRiotId);
      });
      if (isDuplicate) {
        throw new BadRequestException(
          'Trận đấu này đã tồn tại trong danh sách Tiến độ & Trận đấu. Không thể thêm 2 trận trùng nhau!',
        );
      }
    } else if (body.reason && String(body.reason).trim()) {
      const normChamp = String(body.champion || '').trim().toLowerCase();
      const normReason = String(body.reason || '').trim().toLowerCase();
      const isDupManual = order.match_history.some(
        (m: any) =>
          String(m?.champion || '').trim().toLowerCase() === normChamp &&
          String(m?.result || '').toUpperCase() === incomingResult &&
          Number(m?.lp_change || 0) === incomingLpChange &&
          String(m?.reason || '').trim().toLowerCase() === normReason,
      );
      if (isDupManual) {
        throw new BadRequestException(
          'Trận đấu này bị trùng với một trận đã có trong danh sách Tiến độ & Trận đấu!',
        );
      }
    }

    // Giới hạn số trận đấu đối với Cày Theo Số Trận Thắng (tính theo trận Thắng) hoặc Phân Hạng Đầu Mùa (tính tổng trận)
    const isMatchesService = order.serviceType === 'MATCHES' || order.details?.is_matches;
    const isPlacementsService = order.serviceType === 'PLACEMENTS' || order.details?.is_placements;
    if (isMatchesService || isPlacementsService) {
      const maxAllowed = Number(
        order.details?.match_count ||
        order.details?.placement_matches ||
        order.details?.matches ||
        order.details?.steps_count ||
        order.details?.num_games ||
        (isMatchesService ? 10 : 5)
      );
      if (isMatchesService) {
        const currentWins = order.match_history.filter((m: any) => m.result === 'WIN').length;
        if (currentWins >= maxAllowed) {
          throw new BadRequestException(`Đơn hàng đã đạt đủ ${currentWins}/${maxAllowed} trận thắng theo cam kết. Bạn có thể báo cáo hoàn thành!`);
        }
      } else if (order.match_history.length >= maxAllowed) {
        throw new BadRequestException(`Đơn hàng đã cập nhật đủ ${order.match_history.length}/${maxAllowed} trận theo yêu cầu. Không thể thêm trận vượt quá số lượng!`);
      }
    }

    const newMatch: any = {
      match_id: new Types.ObjectId().toString(),
      mode: body.mode || 'Rank Đơn/Đôi',
      champion: body.champion || '',
      result: body.result || 'WIN',
      lp_change: Number(body.lp_change) || 0,
      reason: body.reason || '',
      riotMatchId: body.riotMatchId || '',
      detail: this.sanitizeMatchDetail(body.detail),
      timestamp: new Date(),
    };

    order.match_history.unshift(newMatch);

    if (body.leagueInfo) {
      const details = order.details || {};
      order.details = {
        ...details,
        current_rank: `${body.leagueInfo.tier} ${body.leagueInfo.rank}`,
        current_lp: body.leagueInfo.leaguePoints,
      };
      order.markModified('details');
    }

    order.markModified('match_history');
    await order.save();

    return {
      success: true,
      match_history: order.match_history,
      details: order.details,
    };
  }

  async addOrderMatchesBatch(orderId: string, userId: string, matches: any[], userRole?: string) {
    if (!Array.isArray(matches) || matches.length === 0) {
      throw new BadRequestException('Danh sách trận đấu không hợp lệ hoặc đang trống');
    }

    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const isBooster = order.boosterId && String(order.boosterId) === String(userId);
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    if (!isBooster && !isAdmin) {
      throw new ForbiddenException('Chỉ Booster phụ trách hoặc Quản trị viên mới được thêm trận đấu');
    }

    const isLevelingService = order.serviceType === 'LEVELING' || Boolean(order.details?.is_leveling);
    const orderQueue = (order.details?.queue_type || order.details?.queueType || 'SOLO_DUO').toUpperCase();
    const isSoloDuo = !isLevelingService && ['SOLO', 'SOLO_DUO', 'RANKED_SOLO_5X5', 'RANK_SOLO'].includes(orderQueue);
    const isFlex = !isLevelingService && ['FLEX', 'RANKED_FLEX_SR', 'RANK_FLEX'].includes(orderQueue);

    if (!Array.isArray(order.match_history)) {
      order.match_history = [];
    }

    // Giới hạn số trận đấu đối với Cày Theo Số Trận Thắng (tính theo trận Thắng) hoặc Phân Hạng Đầu Mùa (tính tổng trận)
    const isMatchesService = order.serviceType === 'MATCHES' || order.details?.is_matches;
    const isPlacementsService = order.serviceType === 'PLACEMENTS' || order.details?.is_placements;
    if (isMatchesService || isPlacementsService) {
      const maxAllowed = Number(
        order.details?.match_count ||
        order.details?.placement_matches ||
        order.details?.matches ||
        order.details?.steps_count ||
        order.details?.num_games ||
        (isMatchesService ? 10 : 5)
      );
      if (isMatchesService) {
        const currentWins = order.match_history.filter((m: any) => m.result === 'WIN').length;
        if (currentWins >= maxAllowed) {
          throw new BadRequestException(`Đơn hàng đã đạt đủ ${currentWins}/${maxAllowed} trận thắng theo cam kết. Bạn có thể báo cáo hoàn thành!`);
        }
      } else if (order.match_history.length >= maxAllowed) {
        throw new BadRequestException(`Đơn hàng đã cập nhật đủ ${order.match_history.length}/${maxAllowed} trận theo yêu cầu. Không thể thêm trận vượt quá số lượng!`);
      }
    }

    const orderGameCode = (order.details?.game || order.snapshot?.gameCode || '').toUpperCase();
    const pointUnit = orderGameCode.includes('VAL') ? 'RR' : 'LP';

    const existingRiotIds = new Set(
      order.match_history
        .flatMap((m: any) => [
          m?.riotMatchId,
          m?.matchId,
          m?.detail?.metadata?.matchid,
          m?.detail?.metadata?.matchId,
        ])
        .filter(Boolean)
        .map((v: any) => String(v).trim()),
    );

    const newMatchesToAdd: any[] = [];
    const seenBatchRiotIds = new Set<string>();
    let netLpChange = 0;

    for (const m of matches) {
      const riotId = String(
        m.riotMatchId || m.matchId || m.detail?.metadata?.matchid || m.detail?.metadata?.matchId || '',
      ).trim();
      if (riotId) {
        if (existingRiotIds.has(riotId) || seenBatchRiotIds.has(riotId)) {
          throw new BadRequestException(
            `Trận đấu ${riotId} bị trùng lặp với danh sách hiện có. Không thể thêm 2 trận trùng nhau!`,
          );
        }
        seenBatchRiotIds.add(riotId);
      }

      if (!isLevelingService && m.detail?.info?.queueId) {
        const qId = Number(m.detail.info.queueId);
        if (isSoloDuo && qId !== 420) {
          throw new BadRequestException(`Trận đấu ${riotId} không thuộc Chế độ Đơn / Đôi. Vui lòng chỉ thêm các trận Đơn / Đôi.`);
        }
        if (isFlex && qId !== 440) {
          throw new BadRequestException(`Trận đấu ${riotId} không thuộc Chế độ Linh hoạt. Vui lòng chỉ thêm các trận Linh hoạt.`);
        }
      }

      const lp = Number(m.lp_change) || 0;
      const declaredResult = String(m.result || '').toUpperCase();
      if (declaredResult === 'WIN' && lp < 0) {
        throw new BadRequestException(
          `Trận đấu Thắng (${riotId || m.champion || 'WIN'}) không thể có giá trị ${pointUnit} âm (${lp} ${pointUnit})!`,
        );
      }
      netLpChange += lp;

      const newMatch: any = {
        match_id: new Types.ObjectId().toString(),
        mode: m.mode || (isLevelingService ? 'Cày cấp độ' : 'Rank Đơn/Đôi'),
        champion: m.champion || 'League Champion',
        result: m.result === 'LOSS' || lp < 0 ? 'LOSS' : 'WIN',
        lp_change: lp,
        reason: m.reason || (riotId ? `Match: ${riotId}` : ''),
        riotMatchId: riotId,
        detail: this.sanitizeMatchDetail(m.detail),
        timestamp: m.timestamp ? new Date(m.timestamp) : new Date(),
      };

      newMatchesToAdd.push(newMatch);
    }

    if (newMatchesToAdd.length === 0) {
      return {
        success: true,
        message: 'Các trận đấu này đã có sẵn trong lịch sử đơn hàng',
        match_history: order.match_history,
        addedCount: 0,
      };
    }

    if (isMatchesService || isPlacementsService) {
      const maxAllowed = Number(
        order.details?.match_count ||
        order.details?.placement_matches ||
        order.details?.matches ||
        order.details?.steps_count ||
        order.details?.num_games ||
        (isMatchesService ? 10 : 5)
      );
      if (isMatchesService) {
        const currentWins = order.match_history.filter((m: any) => m.result === 'WIN').length;
        const newWins = newMatchesToAdd.filter((m: any) => m.result === 'WIN').length;
        const remainingWins = Math.max(0, maxAllowed - currentWins);
        if (remainingWins === 0) {
          throw new BadRequestException(
            `Đơn hàng đã đạt đủ ${currentWins}/${maxAllowed} trận thắng theo cam kết. Bạn có thể báo cáo hoàn thành!`
          );
        }
        if (newWins > remainingWins) {
          throw new BadRequestException(
            `Đơn hàng chỉ còn thiếu ${remainingWins} trận thắng nữa là đủ ${maxAllowed} trận thắng theo yêu cầu (bạn đang chọn thêm ${newWins} trận thắng).`
          );
        }
      } else {
        const remainingAllowed = Math.max(0, maxAllowed - order.match_history.length);
        if (remainingAllowed === 0) {
          throw new BadRequestException(
            `Đơn hàng đã đủ ${maxAllowed}/${maxAllowed} trận phân hạng theo yêu cầu.`
          );
        }
        if (newMatchesToAdd.length > remainingAllowed) {
          throw new BadRequestException(
            `Đơn hàng chỉ còn thiếu ${remainingAllowed} trận phân hạng nữa là hoàn thành ${maxAllowed} trận theo yêu cầu (bạn đang chọn thêm ${newMatchesToAdd.length} trận).`
          );
        }
      }
    }

    order.match_history.unshift(...newMatchesToAdd);

    if (order.details && typeof order.details === 'object') {
      const currentLp = parseInt(order.details.current_lp || '0', 10);
      if (!isNaN(currentLp)) {
        order.details.current_lp = Math.max(0, currentLp + netLpChange);
        order.markModified('details');
      }
    }

    order.markModified('match_history');
    await order.save();

    return {
      success: true,
      message: `Đã thêm thành công ${newMatchesToAdd.length} trận đấu`,
      match_history: order.match_history,
      addedCount: newMatchesToAdd.length,
      details: order.details,
    };
  }

  async updateOrderMatch(orderId: string, userId: string, body: any, userRole?: string) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const isBooster = order.boosterId && String(order.boosterId) === String(userId);
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    if (!isBooster && !isAdmin) {
      throw new ForbiddenException('Chỉ Booster phụ trách hoặc Quản trị viên mới được sửa trận đấu');
    }

    if (Array.isArray(order.match_history)) {
      const targetId = String(body.matchId);
      const match = order.match_history.find(
        (m: any) => String((m as any)._id) === targetId || m.match_id === targetId,
      );
      if (match) {
        const orderGameCode = (order.details?.game || order.snapshot?.gameCode || '').toUpperCase();
        const pointUnit = orderGameCode.includes('VAL') ? 'RR' : 'LP';
        const nextResult = String(body.result || match.result || 'WIN').toUpperCase();
        const nextLp = body.lp_change !== undefined ? (Number(body.lp_change) || 0) : (Number(match.lp_change) || 0);

        if (nextResult === 'WIN' && nextLp < 0) {
          throw new BadRequestException(
            `Trận đấu Thắng (WIN) không thể có giá trị ${pointUnit} âm (${nextLp} ${pointUnit})!`,
          );
        }

        if (body.mode) match.mode = body.mode;
        if (body.champion) match.champion = body.champion;
        if (body.result) match.result = body.result;
        if (body.lp_change !== undefined) match.lp_change = nextLp;
        if (body.reason !== undefined) match.reason = body.reason;
        if (body.riotMatchId !== undefined) match.riotMatchId = body.riotMatchId;
        if (body.detail !== undefined) match.detail = body.detail;

        order.markModified('match_history');
        await order.save();
      }
    }

    return {
      success: true,
      match_history: order.match_history,
      details: order.details,
    };
  }

  async deleteOrderMatch(orderId: string, userId: string, matchId: string, userRole?: string) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const isBooster = order.boosterId && String(order.boosterId) === String(userId);
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    if (!isBooster && !isAdmin) {
      throw new ForbiddenException('Chỉ Booster phụ trách hoặc Quản trị viên mới được xóa trận đấu');
    }

    if (Array.isArray(order.match_history)) {
      if (String(matchId || '').trim().toUpperCase() === 'ALL') {
        order.match_history = [];
        if (order.details && order.details.start_lp !== undefined) {
          order.details.current_lp = order.details.start_lp;
          order.markModified('details');
        }
      } else {
        order.match_history = order.match_history.filter(
          (m: any) => String((m as any)._id) !== String(matchId) && m.match_id !== String(matchId),
        );
      }
      order.markModified('match_history');
      await order.save();
    }

    return {
      success: true,
      match_history: order.match_history,
    };
  }

  async updateOrderSchedule(orderId: string, userId: string, schedule: any[], userRole?: string) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel.findOne(filter);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const isCustomer = String(order.customerId) === String(userId);
    const isBooster = order.boosterId && String(order.boosterId) === String(userId);
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    if (!isCustomer && !isBooster && !isAdmin) {
      throw new ForbiddenException('Bạn không có quyền cập nhật lịch buổi học');
    }

    const details = order.details || {};
    order.details = { ...details, schedule };
    order.markModified('details');
    await order.save();

    return {
      success: true,
      schedule,
      details: order.details,
    };
  }


  private sanitizeMatchDetail(detail: any): any {
    if (!detail || typeof detail !== 'object') return null;
    try {
      // League of Legends Riot Match v5: Loại bỏ challenges và các trường đồ sộ không dùng đến
      if (detail.info && Array.isArray(detail.info.participants)) {
        return {
          metadata: detail.metadata || null,
          info: {
            gameCreation: detail.info.gameCreation,
            gameDuration: detail.info.gameDuration,
            gameEndTimestamp: detail.info.gameEndTimestamp,
            gameId: detail.info.gameId,
            gameMode: detail.info.gameMode,
            gameType: detail.info.gameType,
            gameVersion: detail.info.gameVersion,
            mapId: detail.info.mapId,
            queueId: detail.info.queueId,
            teams: detail.info.teams,
            participants: detail.info.participants.map((p: any) => {
              const { challenges, PlayerBehavior, ...cleanP } = p;
              delete cleanP.missions;
              delete cleanP.PlayerScore0;
              delete cleanP.PlayerScore1;
              delete cleanP.PlayerScore2;
              delete cleanP.PlayerScore3;
              delete cleanP.PlayerScore4;
              delete cleanP.PlayerScore5;
              delete cleanP.PlayerScore6;
              delete cleanP.PlayerScore7;
              delete cleanP.PlayerScore8;
              delete cleanP.PlayerScore9;
              delete cleanP.PlayerScore10;
              delete cleanP.PlayerScore11;
              return cleanP;
            }),
          },
        };
      }
      return detail;
    } catch {
      return detail;
    }
  }
}
