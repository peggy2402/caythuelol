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
import { partitionBatchMatches } from './batch-matches.util';
import { buildCoachingIcsContent } from '../../../common/utils/ics.util';
import { findCoachingScheduleConflict } from '../../../common/utils/coaching-schedule.util';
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

  async getOrderMatchDetail(orderId: string, matchId: string, userId: string, userRole?: string) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel
      .findOne(filter)
      .select('customerId boosterId status match_history')
      .lean<any>();
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const isCustomer = String(order.customerId) === String(userId);
    const isBooster = order.boosterId && String(order.boosterId) === String(userId);
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    if (!isCustomer && !isBooster && !isAdmin) {
      throw new ForbiddenException('Bạn không có quyền xem chi tiết trận đấu của đơn hàng này');
    }

    const target = String(matchId || '').trim().toLowerCase();
    const found = (order.match_history || []).find((m: any) =>
      [m?._id, m?.match_id, m?.riotMatchId, m?.matchId]
        .filter(Boolean)
        .some((v) => String(v).trim().toLowerCase() === target),
    );

    return {
      success: true,
      detail: found?.detail || null,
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

    const { toInsert, addedIds, skipped } = partitionBatchMatches(order.match_history, matches);

    if (toInsert.length === 0) {
      const dupInOrder = skipped
        .filter((s) => s.reason === 'DUPLICATE_IN_ORDER')
        .map((s) => s.matchId);
      const dupInPayload = skipped
        .filter((s) => s.reason === 'DUPLICATE_IN_PAYLOAD')
        .map((s) => s.matchId);
      const detailParts: string[] = [];
      if (dupInOrder.length > 0) {
        detailParts.push(`đã tồn tại trong đơn hàng (${dupInOrder.slice(0, 3).join(', ')}${dupInOrder.length > 3 ? '...' : ''})`);
      }
      if (dupInPayload.length > 0) {
        detailParts.push(`bị lặp trong danh sách gửi lên (${dupInPayload.slice(0, 3).join(', ')}${dupInPayload.length > 3 ? '...' : ''})`);
      }
      throw new BadRequestException(
        `Tất cả ${skipped.length} trận đấu đều bị trùng lặp: ${detailParts.join('; ')}. Không có trận mới nào để thêm!`,
      );
    }

    const newMatchesToAdd: any[] = [];
    let netLpChange = 0;

    for (const { item: m, rawId: riotId } of toInsert) {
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

    // Atomic update để chống race condition khi 2 request gửi đồng thời
    const newRiotIds = newMatchesToAdd.map((m) => m.riotMatchId).filter(Boolean);
    const atomicFilter: any = { _id: order._id };
    if (newRiotIds.length > 0) {
      atomicFilter['match_history.riotMatchId'] = { $nin: newRiotIds };
    }

    const updateDoc: any = {
      $push: {
        match_history: {
          $each: newMatchesToAdd,
          $position: 0,
        },
      },
    };

    if (order.details && typeof order.details === 'object') {
      const currentLp = parseInt(order.details.current_lp || '0', 10);
      if (!isNaN(currentLp)) {
        updateDoc.$set = { 'details.current_lp': Math.max(0, currentLp + netLpChange) };
      }
    }

    const updatedOrder = await this.orderModel
      .findOneAndUpdate(atomicFilter, updateDoc, { new: true })
      .lean<any>();

    if (!updatedOrder) {
      throw new BadRequestException(
        'Một hoặc nhiều trận đấu vừa được thêm bởi yêu cầu khác cùng lúc. Vui lòng tải lại và thử lại.',
      );
    }

    const summaryMsg =
      skipped.length > 0
        ? `Đã thêm ${newMatchesToAdd.length} trận mới (bỏ qua ${skipped.length} trận trùng lặp)`
        : `Đã thêm thành công ${newMatchesToAdd.length} trận đấu`;

    return {
      success: true,
      message: summaryMsg,
      match_history: updatedOrder.match_history,
      addedCount: newMatchesToAdd.length,
      added: addedIds,
      skipped,
      details: updatedOrder.details,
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

    // Chỉ lấy đúng các trường cần thiết (tránh tải hàng MB match_history.detail gây chậm & 500)
    const order = await this.orderModel
      .findOne(filter)
      .select('_id boosterId details.start_lp')
      .lean<any>();
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    const isBooster = order.boosterId && String(order.boosterId) === String(userId);
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;
    if (!isBooster && !isAdmin) {
      throw new ForbiddenException('Chỉ Booster phụ trách hoặc Quản trị viên mới được xóa trận đấu');
    }

    const isDeleteAll = String(matchId || '').trim().toUpperCase() === 'ALL';
    let updatedOrder: any;

    if (isDeleteAll) {
      const setDoc: Record<string, any> = { match_history: [] };
      if (order.details?.start_lp !== undefined) {
        setDoc['details.current_lp'] = order.details.start_lp;
      }
      updatedOrder = await this.orderModel
        .findOneAndUpdate({ _id: order._id }, { $set: setDoc }, { new: true })
        .select('-match_history.detail')
        .lean<any>();
    } else {
      const pullOr: any[] = [{ match_id: String(matchId) }];
      if (Types.ObjectId.isValid(matchId)) {
        pullOr.push({ _id: new Types.ObjectId(matchId) });
      }
      updatedOrder = await this.orderModel
        .findOneAndUpdate(
          { _id: order._id },
          { $pull: { match_history: { $or: pullOr } } },
          { new: true },
        )
        .select('-match_history.detail')
        .lean<any>();
    }

    return {
      success: true,
      match_history: updatedOrder?.match_history || [],
      details: updatedOrder?.details,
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

  /**
   * Quản lý vòng đời lịch Coaching 1-1:
   * - confirm_schedule: Coach xác nhận giờ học -> gửi Email kèm file .ics + thông báo
   * - propose_reschedule: Một bên đề xuất đổi lịch (miễn phí trước 2h, tối đa 2 lần)
   * - accept_reschedule: Bên còn lại đồng ý đổi lịch -> gửi lại Email .ics mới & reset nhắc lịch
   * - checkin: Điểm danh sẵn sàng trước giờ học (mở trước 30 phút) để chống No-Show
   */
  async handleCoachingAction(
    orderId: string,
    userId: string,
    body: {
      action: 'confirm_schedule' | 'propose_reschedule' | 'accept_reschedule' | 'checkin';
      proposedStartAt?: string;
      reason?: string;
    },
    userRole?: string,
  ) {
    let filter: any;
    if (Types.ObjectId.isValid(orderId)) {
      filter = { $or: [{ _id: new Types.ObjectId(orderId) }, { orderCode: orderId }] };
    } else {
      filter = { orderCode: orderId.trim().toUpperCase() };
    }

    const order = await this.orderModel
      .findOne(filter)
      .populate('customerId', 'username email profile')
      .populate('boosterId', 'username email profile');
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
    if (order.serviceType !== 'COACHING' && !order.details?.is_coaching) {
      throw new BadRequestException('Thao tác này chỉ áp dụng cho đơn Huấn Luyện Coaching 1-1');
    }

    const customerObj: any = order.customerId;
    const boosterObj: any = order.boosterId;
    const customerIdStr = String(customerObj?._id || order.customerId || '');
    const boosterIdStr = String(boosterObj?._id || order.boosterId || '');
    const isCustomer = customerIdStr === String(userId);
    const isBooster = Boolean(boosterIdStr) && boosterIdStr === String(userId);
    const isAdmin = userRole === UserRole.ADMIN || userRole === UserRole.STAFF;

    if (!isCustomer && !isBooster && !isAdmin) {
      throw new ForbiddenException('Bạn không có quyền thao tác lịch Coaching của đơn này');
    }

    const details = { ...(order.details || {}) };
    const orderCode = order.orderCode || order._id.toString().slice(-6).toUpperCase();
    const gameName = String(details.game || order.snapshot?.gameCode || 'LOL').toUpperCase();
    const coachingLabel =
      details.coaching_type_label || details.coaching_type || 'Huấn Luyện Coaching 1-1';
    const hours = Number(details.hours || details.steps_count || 1);
    const unit = details.unit || 'Giờ';
    const frontendUrl = process.env.FRONTEND_URL || 'https://www.leorankgg.vn';
    const orderUrl = `${frontendUrl}/orders/${orderCode}`;

    const sendIcsToBoth = async (startAt: Date, isRescheduled: boolean) => {
      const icsContent = buildCoachingIcsContent({
        orderCode,
        gameName,
        coachingLabel,
        startAt,
        durationMinutes: Math.max(60, hours * 60),
        discordId: details.discord_id,
        discordInviteUrl: details.discord_invite_url,
        orderUrl,
      });

      const recipients = [
        { email: customerObj?.email, name: customerObj?.username || 'Học viên' },
        { email: boosterObj?.email, name: boosterObj?.username || 'Coach' },
      ].filter((r) => Boolean(r.email));

      await Promise.allSettled(
        recipients.map((r) =>
          this.mailService.sendCoachingScheduleEmail({
            to: r.email,
            recipientName: r.name,
            orderCode,
            orderId: order._id.toString(),
            gameName,
            coachingLabel,
            startAt,
            hours,
            unit,
            discordId: details.discord_id,
            icsContent,
            isRescheduled,
          }),
        ),
      );
    };

    if (body.action === 'confirm_schedule') {
      if (!isBooster && !isAdmin) {
        throw new ForbiddenException('Chỉ Coach phụ trách hoặc Admin mới có thể xác nhận chốt lịch');
      }
      if (!details.scheduled_start_at) {
        throw new BadRequestException('Đơn hàng chưa có thời gian bắt đầu dự kiến');
      }
      const startAt = new Date(details.scheduled_start_at);
      if (Number.isNaN(startAt.getTime())) {
        throw new BadRequestException('Thời gian bắt đầu không hợp lệ');
      }
      // Chặn chốt lịch nếu giờ hẹn dự kiến đã trôi qua quá 5 phút (tránh Discord từ chối tạo Scheduled Event & mất nhắc lịch)
      if (startAt.getTime() < Date.now() - 5 * 60 * 1000 && !isAdmin) {
        throw new BadRequestException(
          'Thời gian bắt đầu dự kiến đã trôi qua. Vui lòng bấm "Đề xuất đổi lịch" để chọn khung giờ mới cho cả 2 bên!'
        );
      }
      if (boosterIdStr) {
        const conflict = await findCoachingScheduleConflict({
          orderModel: this.orderModel,
          boosterId: boosterIdStr,
          startAt,
          hours,
          excludeOrderId: order._id as Types.ObjectId,
        });
        if (conflict) {
          throw new BadRequestException(conflict.message);
        }
      }

      details.schedule_status = 'CONFIRMED';
      details.coaching_state = 'SCHEDULED';
      details.schedule_confirmed_at = new Date().toISOString();
      details.pending_reschedule = null;
      details.reminded_24h = false;
      details.reminded_60m = false;
      details.reminded_10m = false;
      details.reminded_15m = false;
      details.reminded_0m = false;
      details.noshow_checked = false;

      const customerDiscordId = customerObj?.profile?.discord_oauth?.discord_user_id || undefined;
      const boosterDiscordId = boosterObj?.profile?.discord_oauth?.discord_user_id || undefined;
      if (customerDiscordId) details.customer_discord_user_id = customerDiscordId;
      if (boosterDiscordId) details.booster_discord_user_id = boosterDiscordId;

      // 1. Tự động đưa Học viên & Coach vào Server LEORANK (guilds.join) + gán Role nếu đã liên kết Discord OAuth2
      if (customerDiscordId) {
        const custToken = await this.discordService.getValidUserAccessToken(customerObj).catch(() => null);
        await this.discordService
          .ensureUserInGuild({ discordUserId: customerDiscordId, accessToken: custToken, roleType: 'CUSTOMER' })
          .catch(() => {});
      }
      if (boosterDiscordId) {
        const boostToken = await this.discordService.getValidUserAccessToken(boosterObj).catch(() => null);
        await this.discordService
          .ensureUserInGuild({ discordUserId: boosterDiscordId, accessToken: boostToken, roleType: 'BOOSTER' })
          .catch(() => {});
      }

      // 2. Tự động tạo phòng Voice Coaching (Private nếu có đủ Discord ID OAuth2) + Discord Scheduled Event + DM
      if (!details.discord_voice_channel_id) {
        const room = await this.discordService
          .createCoachingRoom({
            orderCode,
            gameName,
            customerName: customerObj?.username,
            boosterName: boosterObj?.username,
            customerDiscordId,
            boosterDiscordId,
          })
          .catch(() => null);
        if (room?.voiceChannelId) {
          details.discord_voice_channel_id = room.voiceChannelId;
          details.discord_invite_url = room.inviteUrl;
          details.discord_deep_link = room.deepLink;
          details.discord_room_private = room.isPrivate;

          // Tạo Discord Scheduled Event gắn với phòng Voice để Discord tự nhắc lịch
          const eventId = await this.discordService
            .createCoachingScheduledEvent({
              voiceChannelId: room.voiceChannelId,
              orderCode,
              gameName,
              coachingLabel,
              startAt,
              hours: details.hours || 1,
            })
            .catch(() => null);
          if (eventId) {
            details.discord_event_id = eventId;
          }

          this.discordService
            .sendCoachingVoicePing({
              voiceChannelId: room.voiceChannelId,
              orderCode,
              orderId: order._id.toString(),
              gameName,
              coachingLabel,
              startAt,
              hours: details.hours || 1,
              customerDiscord: customerDiscordId || details.discord_id || customerObj?.profile?.discord_id,
              boosterDiscord: boosterDiscordId || boosterObj?.profile?.discord_id,
              isWelcome: true,
            })
            .catch(() => {});

          // Gửi DM Rich Embed (bullet + highlight + nút bấm 1 chạm) tới Học viên & Coach
          const dmTargets = [customerDiscordId, boosterDiscordId].filter((id): id is string => Boolean(id));
          for (const targetDiscordId of dmTargets) {
            this.discordService
              .sendCoachingScheduleDm(targetDiscordId, {
                event: 'SCHEDULED',
                orderCode,
                gameName,
                startAt,
                hours: Number(details.hours || 1),
                voiceUrl: room.deepLink || room.inviteUrl,
                orderUrl,
              })
              .catch(() => {});
          }
        }
      }

      order.details = details;
      order.markModified('details');
      await order.save();

      sendIcsToBoth(startAt, false).catch(() => {});

      const timeDisplay = startAt.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
      if (customerIdStr) {
        this.notificationsService
          .notifyUser({
            userId: customerIdStr,
            title: `Coach đã chốt lịch Coaching #${orderCode}`,
            message: `Lịch học bắt đầu lúc ${timeDisplay}. Phòng Voice Discord đã được tạo sẵn — bấm vào để xem chi tiết.`,
            type: 'ORDER_UPDATE',
            variant: 'success',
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

      return {
        success: true,
        message: 'Đã xác nhận chốt lịch Coaching và gửi file báo thức (.ics) qua Email cho cả 2 bên!',
        details: order.details,
      };
    }

    if (body.action === 'propose_reschedule') {
      if (!body.proposedStartAt) {
        throw new BadRequestException('Vui lòng chọn thời gian đổi lịch mới');
      }
      const nextDate = new Date(body.proposedStartAt);
      if (Number.isNaN(nextDate.getTime()) || nextDate.getTime() < Date.now() + 10 * 60 * 1000) {
        throw new BadRequestException('Thời gian đề xuất mới phải sau hiện tại ít nhất 10 phút');
      }
      if (boosterIdStr) {
        const conflict = await findCoachingScheduleConflict({
          orderModel: this.orderModel,
          boosterId: boosterIdStr,
          startAt: nextDate,
          hours,
          excludeOrderId: order._id as Types.ObjectId,
        });
        if (conflict) {
          throw new BadRequestException(conflict.message);
        }
      }

      const currentCount = Number(details.reschedule_count || 0);
      if (currentCount >= 2 && !isAdmin) {
        throw new BadRequestException('Đơn hàng đã đạt tối đa 2 lần đổi lịch. Vui lòng liên hệ hỗ trợ nếu có sự cố đặc biệt.');
      }

      const prevStartMs = details.scheduled_start_at
        ? new Date(details.scheduled_start_at).getTime()
        : null;
      const isUrgent = Boolean(prevStartMs && prevStartMs - Date.now() < 2 * 60 * 60 * 1000);
      const proposedBy = isBooster ? 'BOOSTER' : 'CUSTOMER';

      details.schedule_status = 'PENDING_RESCHEDULE';
      details.pending_reschedule = {
        proposedStartAt: nextDate.toISOString(),
        proposedBy,
        reason: String(body.reason || '').trim() || 'Bận đột xuất, đề xuất đổi sang khung giờ khác',
        isUrgent,
        proposedAt: new Date().toISOString(),
      };

      order.details = details;
      order.markModified('details');
      await order.save();

      const targetUserId = isBooster ? customerIdStr : boosterIdStr;
      const actorLabel = isBooster ? 'Coach' : 'Học viên';
      const timeDisplay = nextDate.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
      if (targetUserId) {
        this.notificationsService
          .notifyUser({
            userId: targetUserId,
            title: `${actorLabel} đề xuất đổi lịch Coaching #${orderCode}`,
            message: `Đề xuất chuyển sang ${timeDisplay}${details.pending_reschedule.reason ? ` — Lý do: ${details.pending_reschedule.reason}` : ''}. Vui lòng vào xác nhận.`,
            type: 'ORDER_UPDATE',
            variant: 'warning',
            link: `/orders/${order._id}`,
          })
          .catch(() => {});
      }

      return {
        success: true,
        message: 'Đã gửi đề xuất đổi lịch mới, chờ bên còn lại xác nhận!',
        details: order.details,
      };
    }

    if (body.action === 'accept_reschedule') {
      const pending = details.pending_reschedule;
      if (!pending || !pending.proposedStartAt) {
        throw new BadRequestException('Không có yêu cầu đổi lịch nào đang chờ duyệt');
      }
      if (!isAdmin) {
        if (pending.proposedBy === 'BOOSTER' && !isCustomer) {
          throw new ForbiddenException('Chờ Học viên xác nhận lịch đề xuất này');
        }
        if (pending.proposedBy === 'CUSTOMER' && !isBooster) {
          throw new ForbiddenException('Chờ Coach xác nhận lịch đề xuất này');
        }
      }

      const nextDate = new Date(pending.proposedStartAt);
      if (boosterIdStr) {
        const conflict = await findCoachingScheduleConflict({
          orderModel: this.orderModel,
          boosterId: boosterIdStr,
          startAt: nextDate,
          hours,
          excludeOrderId: order._id as Types.ObjectId,
        });
        if (conflict) {
          throw new BadRequestException(conflict.message);
        }
      }
      details.scheduled_start_at = nextDate.toISOString();
      details.schedule_status = 'CONFIRMED';
      details.coaching_state = 'SCHEDULED';
      details.schedule_confirmed_at = new Date().toISOString();
      details.reschedule_count = Number(details.reschedule_count || 0) + 1;
      details.pending_reschedule = null;
      details.reminded_24h = false;
      details.reminded_60m = false;
      details.reminded_10m = false;
      details.reminded_15m = false;
      details.reminded_0m = false;
      details.noshow_checked = false;
      details.customer_checkin_at = null;
      details.booster_checkin_at = null;

      // Đồng bộ lại thời gian trên Discord Scheduled Event (hoặc tạo mới nếu chưa có)
      if (details.discord_event_id) {
        await this.discordService
          .updateCoachingScheduledEvent({
            eventId: details.discord_event_id,
            startAt: nextDate,
            hours: Number(details.hours || 1),
          })
          .catch(() => {});
      } else if (details.discord_voice_channel_id) {
        const newEventId = await this.discordService
          .createCoachingScheduledEvent({
            voiceChannelId: details.discord_voice_channel_id,
            orderCode,
            gameName,
            coachingLabel,
            startAt: nextDate,
            hours: Number(details.hours || 1),
          })
          .catch(() => null);
        if (newEventId) details.discord_event_id = newEventId;
      }

      // Gửi DM Rich Embed cập nhật lịch mới (bullet + highlight + nút bấm 1 chạm) cho cả 2 bên
      const dmRecipients = [
        details.customer_discord_user_id || customerObj?.profile?.discord_oauth?.discord_user_id,
        details.booster_discord_user_id || boosterObj?.profile?.discord_oauth?.discord_user_id,
      ].filter((id): id is string => Boolean(id));
      for (const targetDiscordId of dmRecipients) {
        this.discordService
          .sendCoachingScheduleDm(targetDiscordId, {
            event: 'RESCHEDULED',
            orderCode,
            gameName,
            startAt: nextDate,
            hours: Number(details.hours || 1),
            voiceUrl: details.discord_deep_link || details.discord_invite_url,
            orderUrl,
          })
          .catch(() => {});
      }

      order.details = details;
      order.markModified('details');
      await order.save();

      sendIcsToBoth(nextDate, true).catch(() => {});

      const targetUserId = isBooster ? customerIdStr : boosterIdStr;
      const timeDisplay = nextDate.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
      if (targetUserId) {
        this.notificationsService
          .notifyUser({
            userId: targetUserId,
            title: `Đã chốt lịch Coaching mới #${orderCode}`,
            message: `Lịch học mới được xác nhận lúc ${timeDisplay}. Phòng Voice Discord đã được cập nhật theo khung giờ mới.`,
            type: 'ORDER_UPDATE',
            variant: 'success',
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

      return {
        success: true,
        message: 'Đã đồng ý đổi lịch và gửi file lịch báo thức (.ics) mới qua Email!',
        details: order.details,
      };
    }

    if (body.action === 'checkin') {
      if (!details.scheduled_start_at) {
        throw new BadRequestException('Chưa có lịch học để điểm danh');
      }
      const startMs = new Date(details.scheduled_start_at).getTime();
      if (Date.now() < startMs - 30 * 60 * 1000 && !isAdmin) {
        throw new BadRequestException('Cổng Điểm danh sẵn sàng mở trước giờ học 30 phút!');
      }

      const nowIso = new Date().toISOString();
      if (isBooster) {
        details.booster_checkin_at = nowIso;
      } else if (isCustomer) {
        details.customer_checkin_at = nowIso;
      }

      order.details = details;
      order.markModified('details');
      await order.save();

      const targetUserId = isBooster ? customerIdStr : boosterIdStr;
      const actorLabel = isBooster ? 'Coach' : 'Học viên';
      if (targetUserId) {
        this.notificationsService
          .notifyUser({
            userId: targetUserId,
            title: `${actorLabel} đã điểm danh sẵn sàng #${orderCode}`,
            message: `${actorLabel} đã check-in sẵn sàng cho buổi Coaching 1-1. Hãy kết nối Discord ngay!`,
            type: 'ORDER_UPDATE',
            variant: 'info',
            link: `/orders/${order._id}`,
          })
          .catch(() => {});
      }

      return {
        success: true,
        message: 'Điểm danh sẵn sàng thành công! Hệ thống đã thông báo cho bên còn lại.',
        details: order.details,
      };
    }

    throw new BadRequestException('Hành động Coaching không hợp lệ');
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
