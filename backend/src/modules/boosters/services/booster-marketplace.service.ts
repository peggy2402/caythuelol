import { Injectable, NotFoundException, BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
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
import { MailService } from '../../../common/mail.service';
import { DEFAULT_SERVICE_SETTINGS } from './booster-constants';

const BOOSTER_PING_COOLDOWN_MS = 30 * 1000; // 30 giây giữa 2 lần ping
const BOOSTER_PING_MAX_COUNT = 10; // Tối đa 10 lần ping / 24h mỗi cặp khách-booster
const BOOSTER_PING_WINDOW_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class BoosterMarketplaceService {
  private readonly pingCooldownMap = new Map<
    string,
    { count: number; windowStart: number; lastPingAt: number }
  >();

  constructor(
    @InjectModel('User') private userModel: Model<IUser>,
    @InjectModel('BoosterProfile') private boosterProfileModel: Model<IBoosterProfile>,
    @InjectModel('BoosterApplication') private boosterAppModel: Model<IBoosterApplication>,
    @InjectModel('Order') private orderModel: Model<IOrder>,
    @InjectModel('Transaction') private transactionModel: Model<ITransaction>,
    private jwtService: JwtService,
    private notificationsService: NotificationsService,
    private chatGateway: ChatGateway,
    private mailService: MailService,
  ) {}

  getAvailableServiceTypes(gameCode?: string) {
    const rawCode = (gameCode || 'LOL').toUpperCase().trim();
    const code = ['AOV', 'LIENQUAN', 'LQM', 'ARENA_OF_VALOR'].includes(rawCode)
      ? 'AOV'
      : ['VAL', 'VALORANT'].includes(rawCode)
        ? 'VALORANT'
        : ['LMHT', 'LOL'].includes(rawCode)
          ? 'LOL'
          : ['DTCL', 'TFT'].includes(rawCode)
            ? 'TFT'
            : rawCode;
    const map: Record<string, any[]> = {
      LOL: [
        {
          serviceType: 'rank-boost',
          name: 'Cày Rank / Elo Siêu Tốc',
          desc: 'Leo rank bước nhảy từ Sắt IV đến Cao Thủ với tỷ lệ thắng cao.',
          pricingType: 'TIER_MATRIX',
          defaultPrice: 0,
          allowDeposit: false,
          depositPercent: 100,
          requiresRankSteps: true,
        },
        {
          serviceType: 'net-wins',
          name: 'Cày Điểm Cao Thủ / Thách Đấu',
          desc: 'Cày điểm LP Cao Thủ, Đại Cao Thủ, Thách Đấu tính theo điểm.',
          pricingType: 'TIER_PER_POINT',
          defaultPrice: 1500,
          allowDeposit: true,
          depositPercent: 30,
          unitName: 'Điểm LP',
          tierRates: {
            master: 1000,
            grandmaster: 1500,
            challenger: 2000,
          },
        },
        {
          serviceType: 'matches',
          name: 'Cày Theo Số Trận Thắng',
          desc: 'Cam kết hoàn thành đủ số trận Thắng theo yêu cầu — phát sinh trận thua sẽ được Booster đánh bù miễn phí.',
          pricingType: 'PER_UNIT',
          defaultPrice: 35000,
          unitName: 'Trận thắng',
          allowDeposit: false,
          depositPercent: 100,
        },
        {
          serviceType: 'placements',
          name: 'Phân Hạng Đầu Mùa (5 Trận)',
          desc: 'Đảm bảo kết quả 5 trận phân hạng cao nhất để khởi đầu mùa giải thuận lợi.',
          pricingType: 'FIXED',
          defaultPrice: 150000,
          allowDeposit: false,
          depositPercent: 100,
        },
        {
          serviceType: 'promotion',
          name: 'Chuỗi Thăng Hạng',
          desc: 'Vượt chuỗi thăng hạng BO3/BO5 an toàn và nhanh gọn.',
          pricingType: 'FIXED',
          defaultPrice: 80000,
          allowDeposit: false,
          depositPercent: 100,
        },
        {
          serviceType: 'leveling',
          name: 'Cày Cấp Độ 1-30',
          desc: 'Cày cấp tài khoản lên cấp 30 nhanh nhất, tối đa Tinh Hoa Lam.',
          pricingType: 'FIXED',
          defaultPrice: 120000,
          allowDeposit: false,
          depositPercent: 100,
        },
        {
          serviceType: 'coaching',
          name: 'Huấn Luyện Coaching',
          desc: 'Dạy kèm 1-1, phân tích replay, duo cùng Booster.',
          pricingType: 'PER_UNIT',
          defaultPrice: 100000,
          unitName: 'Giờ học',
          allowDeposit: true,
          depositPercent: 50,
        },
        {
          serviceType: 'mastery',
          name: 'Cày Thông Thạo Tướng',
          desc: 'Cày điểm thông thạo & nâng cấp mốc biểu cảm cho vị tướng yêu thích.',
          pricingType: 'PER_UNIT',
          defaultPrice: 60000,
          unitName: 'Mốc cấp',
          allowDeposit: false,
          depositPercent: 100,
        },
        {
          serviceType: 'keo-rank',
          slug: 'keo-rank',
          name: 'Kéo Rank (Chơi Cùng Không Cần Mật Khẩu)',
          desc: 'Chơi cùng Booster theo Số trận hoặc theo Giờ (tối đa 24h) — chỉ cần điền Ingame & Check Rank, không cần giao mật khẩu.',
          pricingType: 'PER_UNIT',
          defaultPrice: 10000,
          unitName: 'Trận',
          allowDeposit: false,
          depositPercent: 100,
          customConfig: {
            playMode: 'DUO_INGAME',
            unitKind: 'MATCH',
            pricePerMatch: 10000,
            pricePerHour: 25000,
            minQuantity: 1,
            maxQuantity: 30,
            requireChampionSelect: false,
            allowDiscordOptional: true,
            showQueueType: true,
            allowSchedule: true,
          },
        },
      ],
      VALORANT: [
        {
          serviceType: 'rank-boost',
          name: 'Cày Rank Valorant (Iron ➔ Radiant)',
          desc: 'Leo rank từ Iron đến Radiant với aim sắc bén, tỷ lệ thắng cao và hoàn thành siêu tốc.',
          pricingType: 'TIER_MATRIX',
          defaultPrice: 0,
          allowDeposit: false,
          depositPercent: 100,
          requiresRankSteps: true,
        },
        {
          serviceType: 'net-wins',
          name: 'Cày Điểm RR (Immortal / Radiant)',
          desc: 'Cày điểm xếp hạng Rank Rating (RR) bậc Immortal và Radiant theo điểm số hoặc chuỗi trận.',
          pricingType: 'TIER_PER_POINT',
          defaultPrice: 5000,
          unitName: 'Điểm RR',
          allowDeposit: true,
          depositPercent: 40,
          tierRates: {
            immortal1_2: 5000,
            immortal2_3: 7000,
            immortal3_radiant: 10000,
          },
        },
        {
          serviceType: 'placements',
          name: 'Phân Hạng Valorant (5 Trận)',
          desc: 'Đảm bảo kết quả 5 trận phân hạng đạt Rank khởi đầu cao nhất trong Episode/Act mới.',
          pricingType: 'FIXED',
          defaultPrice: 180000,
          allowDeposit: false,
          depositPercent: 100,
        },
        {
          serviceType: 'leveling',
          name: 'Cày Cấp 20 Mở Khóa Đấu Xếp Hạng',
          desc: 'Cày cấp tài khoản lên Level 20 để mở khóa chế độ Competitive (Đấu Xếp Hạng) nhanh chóng.',
          pricingType: 'FIXED',
          defaultPrice: 150000,
          allowDeposit: false,
          depositPercent: 100,
        },
        {
          serviceType: 'coaching',
          name: 'Huấn Luyện Coaching 1-1 (Aim & Lineup)',
          desc: 'Hướng dẫn kê tâm, setup góc bắn, lineup kỹ năng và đọc map cùng Booster Radiant.',
          pricingType: 'PER_UNIT',
          defaultPrice: 120000,
          unitName: 'Giờ học',
          allowDeposit: true,
          depositPercent: 50,
        },
        {
          serviceType: 'keo-rank',
          slug: 'keo-rank',
          name: 'Kéo Rank Valorant (Chơi Cùng Không Cần Mật Khẩu)',
          desc: 'Chơi cùng Booster theo Số trận hoặc theo Giờ (tối đa 24h) — chỉ cần điền Riot ID & Check Rank, không cần giao mật khẩu.',
          pricingType: 'PER_UNIT',
          defaultPrice: 15000,
          unitName: 'Trận',
          allowDeposit: false,
          depositPercent: 100,
          customConfig: {
            playMode: 'DUO_INGAME',
            unitKind: 'MATCH',
            pricePerMatch: 15000,
            pricePerHour: 35000,
            minQuantity: 1,
            maxQuantity: 30,
            requireChampionSelect: false,
            allowDiscordOptional: true,
            showQueueType: true,
            allowSchedule: true,
          },
        },
      ],
      TFT: [
        {
          serviceType: 'rank-boost',
          name: 'Cày Rank ĐTCL (Sắt ➔ Thách Đấu)',
          desc: 'Leo rank cờ ĐTCL chuẩn meta, tối ưu kinh tế và bài đấu.',
          pricingType: 'TIER_MATRIX',
          defaultPrice: 0,
          allowDeposit: false,
          depositPercent: 100,
          requiresRankSteps: true,
        },
        {
          serviceType: 'net-wins',
          name: 'Cày Top 1-4 & LP Thách Đấu',
          desc: 'Đảm bảo tỷ lệ vào Top 4 và cày điểm LP bậc Cao Thủ / Thách Đấu ĐTCL.',
          pricingType: 'PER_UNIT',
          defaultPrice: 2000,
          unitName: 'Điểm LP',
          allowDeposit: true,
          depositPercent: 30,
        },
        {
          serviceType: 'placements',
          name: 'Phân Hạng Đầu Mùa ĐTCL (5 Trận)',
          desc: 'Bắn chuỗi phân hạng khởi đầu mùa giải đạt vị trí cao nhất.',
          pricingType: 'FIXED',
          defaultPrice: 140000,
          allowDeposit: false,
          depositPercent: 100,
        },
        {
          serviceType: 'coaching',
          name: 'Huấn Luyện Xoay Bài & Eco 1-1',
          desc: 'Kèm 1-1 trực tiếp trong trận, hướng dẫn quản lý vàng, xoay bài linh hoạt theo roll.',
          pricingType: 'PER_UNIT',
          defaultPrice: 100000,
          unitName: 'Giờ học',
          allowDeposit: true,
          depositPercent: 50,
        },
      ],
      CS2: [
        {
          serviceType: 'rank-boost',
          name: 'Cày Điểm CS Rating Premier',
          desc: 'Tăng điểm CS Rating từ 5.000 đến 25.000+ điểm Premier chuyên nghiệp.',
          pricingType: 'PER_UNIT',
          defaultPrice: 25000,
          unitName: '1.000 Điểm',
          allowDeposit: true,
          depositPercent: 40,
        },
        {
          serviceType: 'net-wins',
          name: 'Cày Trận Thắng Premier',
          desc: 'Bắn đảm bảo trận thắng ròng, tăng tỷ lệ winrate tài khoản.',
          pricingType: 'PER_UNIT',
          defaultPrice: 35000,
          unitName: 'Trận thắng',
          allowDeposit: true,
          depositPercent: 50,
        },
        {
          serviceType: 'placements',
          name: 'Phân Hạng Đầu Mùa (10 Trận)',
          desc: 'Bắn 10 trận mở điểm CS Rating với winrate 80%+.',
          pricingType: 'FIXED',
          defaultPrice: 200000,
          allowDeposit: false,
          depositPercent: 100,
        },
        {
          serviceType: 'coaching',
          name: 'Huấn Luyện Aim & Nades 1-1',
          desc: 'Dạy line-up smoke, flash, molly và chỉnh crosshair placement.',
          pricingType: 'PER_UNIT',
          defaultPrice: 120000,
          unitName: 'Giờ học',
          allowDeposit: true,
          depositPercent: 50,
        },
      ],
      DOTA2: [
        {
          serviceType: 'rank-boost',
          name: 'Cày Điểm MMR Dota 2',
          desc: 'Leo điểm MMR từ Herald đến Immortal cùng Booster top bảng xếp hạng.',
          pricingType: 'PER_UNIT',
          defaultPrice: 30000,
          unitName: '100 MMR',
          allowDeposit: true,
          depositPercent: 40,
        },
        {
          serviceType: 'net-wins',
          name: 'Cày Trận Thắng Dota 2',
          desc: 'Đảm bảo thắng ròng các trận đấu xếp hạng.',
          pricingType: 'PER_UNIT',
          defaultPrice: 40000,
          unitName: 'Trận thắng',
          allowDeposit: true,
          depositPercent: 50,
        },
        {
          serviceType: 'placements',
          name: 'Phân Hạng Calibration (10 Trận)',
          desc: 'Phân hạng điểm khởi đầu mùa giải cao nhất có thể.',
          pricingType: 'FIXED',
          defaultPrice: 220000,
          allowDeposit: false,
          depositPercent: 100,
        },
        {
          serviceType: 'coaching',
          name: 'Coaching 1-1 Dota 2',
          desc: 'Phân tích replay, kiểm soát laning phase, macro game.',
          pricingType: 'PER_UNIT',
          defaultPrice: 120000,
          unitName: 'Giờ học',
          allowDeposit: true,
          depositPercent: 50,
        },
      ],
      OVERWATCH2: [
        {
          serviceType: 'rank-boost',
          name: 'Cày Rank Overwatch 2 (Bronze ➔ Grandmaster)',
          desc: 'Leo rank theo bậc từ Bronze đến Grandmaster / Top 500.',
          pricingType: 'TIER_MATRIX',
          defaultPrice: 0,
          allowDeposit: false,
          depositPercent: 100,
          requiresRankSteps: true,
        },
        {
          serviceType: 'net-wins',
          name: 'Cày Trận Thắng Overwatch 2',
          desc: 'Đảm bảo chuỗi trận thắng ròng các vị trí Tank / Damage / Support.',
          pricingType: 'PER_UNIT',
          defaultPrice: 35000,
          unitName: 'Trận thắng',
          allowDeposit: true,
          depositPercent: 50,
        },
        {
          serviceType: 'placements',
          name: 'Phân Hạng Mùa Giải (5 Trận)',
          desc: 'Đảm bảo kết quả 5 trận phân hạng cao nhất.',
          pricingType: 'FIXED',
          defaultPrice: 180000,
          allowDeposit: false,
          depositPercent: 100,
        },
        {
          serviceType: 'coaching',
          name: 'Huấn Luyện Coaching 1-1',
          desc: 'Hướng dẫn định vị trí, phối hợp combo chiêu cuối và aim.',
          pricingType: 'PER_UNIT',
          defaultPrice: 120000,
          unitName: 'Giờ học',
          allowDeposit: true,
          depositPercent: 50,
        },
      ],
      AOV: [
        {
          serviceType: 'rank-boost',
          name: 'Cày Rank Liên Quân (Theo Bậc)',
          desc: 'Leo rank từ Đồng đến Cao Thủ (25k–160k/bậc) & tùy chỉnh từ Cao Thủ lên Đại Cao Thủ, Chiến Tướng, Huyền Thoại.',
          pricingType: 'TIER_MATRIX',
          defaultPrice: 0,
          allowDeposit: false,
          depositPercent: 100,
          requiresRankSteps: true,
        },
        {
          serviceType: 'net-wins',
          name: 'Cày Theo Số Sao (Đồng ➔ Chiến Tướng 99★+)',
          desc: 'Tính tiền theo từng Sao (5k–30k+/sao) từ Đồng–Kim Cương, Tinh Anh, Cao Thủ, Đại Cao Thủ đến Chiến Tướng.',
          pricingType: 'TIER_PER_POINT',
          defaultPrice: 5000,
          unitName: 'Sao',
          allowDeposit: true,
          depositPercent: 40,
          tierRates: { ...DEFAULT_AOV_STAR_RATES },
        },
        {
          serviceType: 'matches',
          name: 'Cày Theo Số Trận Thắng Liên Quân',
          desc: 'Cam kết hoàn thành đủ số trận Thắng xếp hạng / đấu thường — nếu thua Booster sẽ đánh bù miễn phí.',
          pricingType: 'PER_UNIT',
          defaultPrice: 15000,
          unitName: 'Trận thắng',
          allowDeposit: false,
          depositPercent: 100,
        },
        {
          serviceType: 'slot-cam-acc',
          slug: 'slot-cam-acc',
          name: 'Slot Cầm Acc (Theo Giờ / Trận)',
          desc: 'Booster trực tiếp cầm acc khách leo rank hoặc đánh thường, tính phí linh hoạt theo Giờ (tối đa 24h) hoặc Số trận.',
          pricingType: 'PER_UNIT',
          defaultPrice: 15000,
          unitName: 'Trận',
          allowDeposit: false,
          depositPercent: 100,
          customConfig: {
            playMode: 'ACCOUNT_SHARE',
            unitKind: 'MATCH',
            pricePerMatch: 15000,
            pricePerHour: 30000,
            minQuantity: 1,
            maxQuantity: 30,
            requireChampionSelect: false,
            allowDiscordOptional: false,
            showQueueType: true,
            allowSchedule: true,
          },
        },
        {
          serviceType: 'slot-cung',
          slug: 'slot-cung',
          name: 'Slot Cứng (Chơi Cùng Booster)',
          desc: 'Khách vào tổ đội chơi chung trực tiếp với Booster theo Giờ (tối đa 24h) hoặc Số trận — chỉ cần Ingame, không cần giao mật khẩu.',
          pricingType: 'PER_UNIT',
          defaultPrice: 20000,
          unitName: 'Trận',
          allowDeposit: false,
          depositPercent: 100,
          customConfig: {
            playMode: 'DUO_INGAME',
            unitKind: 'MATCH',
            pricePerMatch: 20000,
            pricePerHour: 40000,
            minQuantity: 1,
            maxQuantity: 30,
            requireChampionSelect: false,
            allowDiscordOptional: true,
            showQueueType: true,
            allowSchedule: true,
          },
        },
        {
          serviceType: 'top-tuong',
          slug: 'top-tuong',
          name: 'Cày Top Tướng (Lên Cục Top)',
          desc: 'Booster cầm acc đánh lên cục Top tướng khách yêu cầu (tích lũy dư điểm trước ngày reset). Khách hàng chọn tướng cần cày.',
          pricingType: 'FIXED',
          defaultPrice: 250000,
          unitName: 'Gói',
          allowDeposit: false,
          depositPercent: 100,
          customConfig: {
            playMode: 'ACCOUNT_SHARE',
            unitKind: 'CUSTOM',
            minQuantity: 1,
            maxQuantity: 10,
            requireChampionSelect: true,
            allowDiscordOptional: false,
            showQueueType: true,
            allowSchedule: true,
          },
        },
      ],
      UNIVERSAL: [
        {
          serviceType: 'rank-boost',
          name: 'Cày Rank Xếp Hạng Siêu Tốc',
          desc: 'Leo rank thăng hạng nhanh chóng với tỷ lệ thắng vượt trội.',
          pricingType: 'TIER_MATRIX',
          defaultPrice: 0,
          allowDeposit: false,
          depositPercent: 100,
          requiresRankSteps: true,
        },
        {
          serviceType: 'net-wins',
          name: 'Cày Trận Thắng Đảm Bảo',
          desc: 'Đảm bảo số trận thắng ròng xếp hạng theo yêu cầu.',
          pricingType: 'PER_UNIT',
          defaultPrice: 30000,
          unitName: 'Trận thắng',
          allowDeposit: true,
          depositPercent: 40,
        },
        {
          serviceType: 'placements',
          name: 'Cày Trận Phân Hạng Đầu Mùa',
          desc: 'Đảm bảo kết quả tối đa các trận phân hạng mở màn mùa giải mới.',
          pricingType: 'FIXED',
          defaultPrice: 150000,
          allowDeposit: false,
          depositPercent: 100,
        },
        {
          serviceType: 'coaching',
          name: 'Huấn Luyện Coaching 1-1',
          desc: 'Dạy kèm 1-1, phân tích replay, hướng dẫn kỹ năng nâng cao cùng Booster.',
          pricingType: 'PER_UNIT',
          defaultPrice: 100000,
          unitName: 'Giờ học',
          allowDeposit: true,
          depositPercent: 50,
        },
      ],
    };

    return {
      success: true,
      data: map[code] || map['LOL'],
    };
  }

  async listMarketplaceServices(query: {
    gameCode?: string;
    search?: string;
    boosterId?: string;
    pricingType?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.max(1, Math.min(50, Number(query.limit || 20)));

    const matchQuery: any = { role: UserRole.BOOSTER };
    if (query.boosterId && Types.ObjectId.isValid(query.boosterId)) {
      matchQuery._id = new Types.ObjectId(query.boosterId);
    }

    const boosters = await this.userModel
      .find(matchQuery)
      .select('username profile booster_info')
      .lean();

    const boosterIds = boosters.map((b) => b._id);
    const profiles = await this.boosterProfileModel
      .find({ userId: { $in: boosterIds } })
      .lean();
    const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));

    let allServices: any[] = [];

    // Helper chuẩn hóa mã game để match cả LOL/LMHT, TFT/DTCL, AOV/LIENQUAN
    const normalizeGameCode = (c?: string) => {
      const code = (c || '').toUpperCase().trim();
      if (code === 'LMHT' || code === 'LOL') return 'LOL';
      if (code === 'DTCL' || code === 'TFT') return 'TFT';
      if (code === 'LIENQUAN' || code === 'AOV') return 'AOV';
      if (code === 'TOCCHIEN' || code === 'WILDRIFT') return 'WILDRIFT';
      if (code === 'FCO' || code === 'FCONLINE') return 'FCONLINE';
      return code;
    };

    const targetGameCode = query.gameCode ? normalizeGameCode(query.gameCode) : null;

    for (const b of boosters) {
      const customServices = b.booster_info?.service_settings?.customServices;
      const coupon = b.booster_info?.service_settings?.coupon || null;
      const profile = profileMap.get(b._id.toString());

      // Lấy danh sách tựa game booster thực tế nhận cày (selectedGames)
      const rawSelectedGames = b.booster_info?.service_settings?.selectedGames;
      const selectedGamesList: string[] | null = Array.isArray(rawSelectedGames) && rawSelectedGames.length > 0
        ? rawSelectedGames.map((g: any) => normalizeGameCode(typeof g === 'string' ? g : g.gameCode))
        : null;

      // NẾU BOOSTER KHÔNG NHẬN CÀY TỰA GAME ĐANG TÌM KIẾM -> BỎ QUA HOÀN TOÀN!
      if (selectedGamesList && targetGameCode && !selectedGamesList.includes(targetGameCode)) {
        continue;
      }

      if (Array.isArray(customServices) && customServices.length > 0) {
        for (const s of customServices) {
          if (s.isActive === false) continue;

          const serviceGameCode = normalizeGameCode(s.gameCode);
          const sTypeLower = String(s.serviceType || s.slug || '').toLowerCase().trim();
          if (
            ['battle-pass', 'duo-stack-team', 'duo-boost'].includes(sTypeLower) ||
            (serviceGameCode === 'AOV' && sTypeLower === 'coaching')
          ) {
            continue;
          }

          // Bắt buộc: Tựa game của dịch vụ phải nằm trong selectedGames của booster!
          if (selectedGamesList && !selectedGamesList.includes(serviceGameCode)) {
            continue;
          }

          // Filter by gameCode
          if (targetGameCode) {
            if (serviceGameCode && serviceGameCode !== targetGameCode) {
              continue;
            }
          }

          // Filter by pricingType
          if (query.pricingType && s.pricingType !== query.pricingType) {
            continue;
          }

          // Filter by search keyword
          if (query.search) {
            const q = query.search.toLowerCase().trim();
            const matchName = (s.name || '').toLowerCase().includes(q);
            const matchDesc = (s.desc || '').toLowerCase().includes(q);
            const matchBooster = (b.username || '').toLowerCase().includes(q);
            if (!matchName && !matchDesc && !matchBooster) continue;
          }

          allServices.push({
            ...s,
            booster: {
              _id: b._id,
              username: b.username,
              displayName: profile?.displayName || b.username,
              avatar: b.profile?.avatar || '',
              rating: profile?.rating || b.booster_info?.rating || 0,
              completedOrders: profile?.completedOrders || b.booster_info?.completed_orders || 0,
              coupon: coupon && coupon.isActive ? coupon : null,
            },
          });
        }
      }
    }

    const total = allServices.length;
    const startIndex = (page - 1) * limit;
    const paginated = allServices.slice(startIndex, startIndex + limit);

    return {
      success: true,
      data: paginated,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async getServiceDetail(serviceId: string) {
    if (!serviceId) throw new BadRequestException('Mã dịch vụ không được để trống');

    const cleanId = serviceId.trim();

    // Tìm booster sở hữu dịch vụ này
    const booster = await this.userModel
      .findOne({
        role: UserRole.BOOSTER,
        'booster_info.service_settings.customServices.id': cleanId,
      })
      .select('-password_hash')
      .lean();

    if (!booster) {
      throw new NotFoundException('Không tìm thấy dịch vụ hoặc dịch vụ đã ngừng hoạt động');
    }

    const services = booster.booster_info?.service_settings?.customServices || [];
    const service = services.find((s: any) => s.id === cleanId);

    if (!service) {
      throw new NotFoundException('Không tìm thấy dịch vụ');
    }

    const [profile, app] = await Promise.all([
      this.boosterProfileModel.findOne({ userId: booster._id }).lean(),
      this.boosterAppModel.findOne({ userId: booster._id }).lean(),
    ]);

    const coupon = booster.booster_info?.service_settings?.coupon;

    return {
      success: true,
      service,
      booster: {
        _id: booster._id,
        username: booster.username,
        displayName: profile?.displayName || booster.username,
        avatar: booster.profile?.avatar || '',
        bio: profile?.bio || booster.booster_info?.bio || '',
        rating: profile?.rating || booster.booster_info?.rating || 0,
        completedOrders: profile?.completedOrders || booster.booster_info?.completed_orders || 0,
        currentRank: booster.booster_info?.currentRank || (profile as any)?.currentRank || (app as any)?.currentRank || 'N/A',
        highestRank: booster.booster_info?.highestRank || (profile as any)?.highestRank || (app as any)?.highestRank || 'N/A',
        coupon: coupon && coupon.isActive ? coupon : null,
      },
    };
  }

  async listBoosters(query: {
    search?: string;
    server?: string;
    service?: string;
    game?: string;
    gameCode?: string;
    minRating?: string | number;
    sort?: string;
    onlineOnly?: string | boolean;
    page?: number;
    limit?: number;
  }) {
    const page = Number(query.page || 1);
    const limit = Number(query.limit || 12);
    const skip = (page - 1) * limit;

    const onlineUserIds = this.chatGateway.getOnlineUserIds();
    const onlineSet = new Set(onlineUserIds);
    const filterOnlineOnly = String(query.onlineOnly) === 'true';

    const baseMatch: any = { role: UserRole.BOOSTER, isTestAccount: { $ne: true } };
    if (filterOnlineOnly) {
      const onlineObjectIds = onlineUserIds
        .filter((id) => Types.ObjectId.isValid(id))
        .map((id) => new Types.ObjectId(id));
      baseMatch._id = { $in: onlineObjectIds };
      baseMatch['booster_info.isReady'] = { $ne: false };
    }

    const pipeline: any[] = [
      { $match: baseMatch },
      {
        $lookup: {
          from: 'boosterprofiles',
          localField: '_id',
          foreignField: 'userId',
          as: 'profileDoc',
        },
      },
      { $unwind: { path: '$profileDoc', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: 'bookmarks',
          as: 'favoritedBy',
          pipeline: [{ $project: { _id: 1 } }],
        },
      },
      {
        $addFields: {
          displayName: { $ifNull: ['$profileDoc.displayName', '$username'] },
          avatar: '$profile.avatar',
          favoritesCount: { $size: { $ifNull: ['$favoritedBy', []] } },
          services: {
            $setUnion: [
              { $ifNull: ['$profileDoc.services', []] },
              { $ifNull: ['$booster_info.services', []] },
              { $ifNull: ['$booster_info.service_settings.enabledServices', []] },
            ],
          },
          selectedGames: {
            $cond: {
              if: {
                $and: [
                  { $isArray: '$booster_info.service_settings.selectedGames' },
                  { $gt: [{ $size: '$booster_info.service_settings.selectedGames' }, 0] },
                ],
              },
              then: '$booster_info.service_settings.selectedGames',
              else: {
                $setUnion: [
                  {
                    $map: {
                      input: { $ifNull: ['$profileDoc.games', []] },
                      as: 'g',
                      in: '$$g.gameCode',
                    },
                  },
                  { $ifNull: ['$booster_info.main_games', []] },
                ],
              },
            },
          },
          rating: {
            $cond: {
              if: { $gt: [{ $ifNull: ['$profileDoc.rating', 0] }, 0] },
              then: '$profileDoc.rating',
              else: { $ifNull: ['$booster_info.rating', 0] },
            },
          },
          effectiveRating: {
            $let: {
              vars: {
                rawRating: {
                  $cond: {
                    if: { $gt: [{ $ifNull: ['$profileDoc.rating', 0] }, 0] },
                    then: '$profileDoc.rating',
                    else: { $ifNull: ['$booster_info.rating', 0] },
                  },
                },
              },
              in: {
                $cond: {
                  if: { $gt: ['$$rawRating', 0] },
                  then: '$$rawRating',
                  else: 5,
                },
              },
            },
          },
          completedOrders: {
            $max: [
              { $ifNull: ['$profileDoc.completedOrders', 0] },
              { $ifNull: ['$booster_info.completed_orders', 0] },
            ],
          },
          games: { $ifNull: ['$profileDoc.games', []] },
          cosmetics: { $ifNull: ['$profileDoc.cosmetics', '$booster_info.cosmetics'] },
          bio: { $ifNull: ['$profileDoc.bio', '$booster_info.bio', ''] },
          booster_info: '$booster_info',
        },
      },
    ];

    const andConditions: any[] = [];
    if (query.server) {
      andConditions.push({ 'games.servers': query.server });
    }

    const cleanService = (query.service || '').trim();
    const targetGame = (query.game || query.gameCode || '').trim();

    if (targetGame) {
      let normalized = targetGame.toUpperCase().replace(/[\s-]+/g, '_');
      if (['VAL', 'VALORANT'].includes(normalized)) normalized = 'VALORANT';
      else if (['VALMOBILE', 'VALORANT_MOBILE'].includes(normalized)) normalized = 'VALMOBILE';
      else if (['LOL', 'LMHT', 'LEAGUE', 'LEAGUE_OF_LEGENDS'].includes(normalized)) normalized = 'LOL';
      else if (['TFT', 'DTCL'].includes(normalized)) normalized = 'TFT';
      else if (['CS', 'CS2', 'CSGO'].includes(normalized)) normalized = 'CS2';
      else if (['AOV', 'LQM', 'LIENQUAN', 'ARENA_OF_VALOR'].includes(normalized)) normalized = 'AOV';
      else if (['WILDRIFT', 'WILD_RIFT', 'WR', 'TOCCHIEN'].includes(normalized)) normalized = 'WILDRIFT';
      else if (['DOTA', 'DOTA2'].includes(normalized)) normalized = 'DOTA2';
      else if (['OW2', 'OVERWATCH2'].includes(normalized)) normalized = 'OVERWATCH2';
      else if (['PUBGM', 'PUBGMOBILE', 'PUBG_MOBILE'].includes(normalized)) normalized = 'PUBGMOBILE';
      else if (['FF', 'FREEFIRE', 'FREE_FIRE'].includes(normalized)) normalized = 'FREEFIRE';
      else if (['DF', 'DELTAFORCE', 'DELTA_FORCE'].includes(normalized)) normalized = 'DELTAFORCE';
      else if (['MR', 'MARVELRIVALS', 'MARVEL_RIVALS'].includes(normalized)) normalized = 'MARVELRIVALS';
      else if (['TK2', 'TRUYKICH2'].includes(normalized)) normalized = 'TRUYKICH2';

      const gameRegex = new RegExp(`^(${normalized}|${targetGame})$`, 'i');

      const customServiceMatch: any = {
        $or: [
          { gameCode: { $regex: gameRegex } },
          ...(normalized === 'LOL' ? [{ gameCode: { $exists: false } }] : []),
        ],
        isActive: true,
      };

      // Nếu có yêu cầu dịch vụ cụ thể (VD: net-wins, rank-boost...)
      // Bắt buộc booster phải có chính xác gói dịch vụ đó và đang BẬT!
      if (cleanService) {
        const serviceRegex = new RegExp(`^${cleanService}$`, 'i');
        customServiceMatch.$and = [
          {
            $or: [
              { serviceType: { $regex: serviceRegex } },
              { slug: { $regex: serviceRegex } },
              { id: { $regex: serviceRegex } },
            ],
          },
        ];
      }

      andConditions.push({
        // 1. Tựa game bắt buộc phải nằm trong selectedGames của booster
        $or: [
          {
            'booster_info.service_settings.selectedGames': {
              $elemMatch: { $regex: gameRegex },
            },
          },
          // Fallback nếu booster chưa từng cấu hình studio selectedGames
          {
            'booster_info.service_settings.selectedGames': { $exists: false },
            $or: [
              { 'booster_info.main_games': { $in: [normalized.toLowerCase(), targetGame.toLowerCase(), normalized, targetGame] } },
              { 'profileDoc.games.gameCode': { $regex: gameRegex } },
            ],
          },
        ],
        // 2. Bắt buộc booster phải có dịch vụ tương ứng trong customServices đang BẬT (isActive: true)
        'booster_info.service_settings.customServices': {
          $elemMatch: customServiceMatch,
        },
      });
    } else if (cleanService) {
      const serviceRegex = new RegExp(`^${cleanService}$`, 'i');
      andConditions.push({
        'booster_info.service_settings.customServices': {
          $elemMatch: {
            $or: [
              { serviceType: { $regex: serviceRegex } },
              { slug: { $regex: serviceRegex } },
              { id: { $regex: serviceRegex } },
            ],
            isActive: true,
          },
        },
      });
    }

    const minRating = Number(query.minRating || 0);
    if (!Number.isNaN(minRating) && minRating > 0) {
      andConditions.push({ effectiveRating: { $gte: minRating } });
    }

    if (query.search) {
      andConditions.push({
        $or: [
          { username: { $regex: query.search, $options: 'i' } },
          { displayName: { $regex: query.search, $options: 'i' } },
        ],
      });
    }

    if (andConditions.length > 0) {
      pipeline.push({ $match: { $and: andConditions } });
    }

    let sortStage: any = { effectiveRating: -1, favoritesCount: -1, completedOrders: -1, _id: 1 };
    if (query.sort === 'favorites_desc') {
      sortStage = { favoritesCount: -1, effectiveRating: -1, completedOrders: -1, _id: 1 };
    } else if (query.sort === 'favorites_asc') {
      sortStage = { favoritesCount: 1, effectiveRating: -1, _id: 1 };
    } else if (query.sort === 'rating_asc') {
      sortStage = { effectiveRating: 1, favoritesCount: -1, _id: 1 };
    } else if (query.sort === 'orders_desc') {
      sortStage = { completedOrders: -1, effectiveRating: -1, _id: 1 };
    }
    pipeline.push({ $sort: sortStage });

    pipeline.push({
      $facet: {
        metadata: [{ $count: 'total' }],
        data: [
          { $skip: skip },
          { $limit: limit },
          {
            $project: {
              _id: 1,
              username: 1,
              avatar: 1,
              displayName: 1,
              bio: 1,
              games: 1,
              services: 1,
              rating: 1,
              favoritesCount: 1,
              completedOrders: 1,
              booster_info: 1,
            },
          },
        ],
      },
    });

    const result = await this.userModel.aggregate(pipeline);
    const boosters = (result[0]?.data || [])
      .map((b: any) => ({
        ...b,
        isOnline: onlineSet.has(String(b._id)),
      }))
      .sort((a: any, b: any) => Number(b.isOnline) - Number(a.isOnline));
    const total = result[0]?.metadata[0]?.total || 0;

    return {
      success: true,
      boosters,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async pingBooster(params: {
    customerId: string;
    boosterId: string;
    gameCode?: string;
    serviceType?: string;
  }) {
    if (!Types.ObjectId.isValid(params.boosterId)) {
      throw new BadRequestException('ID Booster không hợp lệ');
    }
    if (String(params.customerId) === String(params.boosterId)) {
      throw new BadRequestException('Bạn không thể tự ping chính mình');
    }

    const [booster, customer] = await Promise.all([
      this.userModel
        .findOne({ _id: new Types.ObjectId(params.boosterId), role: UserRole.BOOSTER })
        .select('username email booster_info.isReady')
        .lean(),
      this.userModel
        .findById(params.customerId)
        .select('username')
        .lean(),
    ]);

    if (!booster) {
      throw new NotFoundException('Không tìm thấy Booster');
    }

    if (this.chatGateway.isUserOnline(params.boosterId)) {
      return {
        success: true,
        alreadyOnline: true,
        message: `Booster @${booster.username} hiện đang trực tuyến và Đã sẵn sàng nhận đơn!`,
      };
    }

    const now = Date.now();
    const key = `${params.customerId}:${params.boosterId}`;
    let entry = this.pingCooldownMap.get(key);
    if (!entry || now - entry.windowStart >= BOOSTER_PING_WINDOW_MS) {
      entry = { count: 0, windowStart: now, lastPingAt: 0 };
    }

    if (entry.count >= BOOSTER_PING_MAX_COUNT) {
      throw new HttpException(
        {
          message: `Bạn đã ping Booster này đủ ${BOOSTER_PING_MAX_COUNT} lần trong hôm nay. Vui lòng thử lại sau hoặc chọn Booster khác.`,
          remainingPings: 0,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const elapsedMs = now - entry.lastPingAt;
    if (entry.lastPingAt > 0 && elapsedMs < BOOSTER_PING_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil((BOOSTER_PING_COOLDOWN_MS - elapsedMs) / 1000);
      throw new HttpException(
        {
          message: `Vui lòng đợi ${retryAfterSeconds} giây trước khi ping lại Booster này.`,
          retryAfterSeconds,
          remainingPings: Math.max(0, BOOSTER_PING_MAX_COUNT - entry.count),
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    entry.count += 1;
    entry.lastPingAt = now;
    this.pingCooldownMap.set(key, entry);

    const gameMap: Record<string, string> = {
      LOL: 'LMHT',
      LMHT: 'LMHT',
      AOV: 'Liên Quân Mobile',
      LIENQUAN: 'Liên Quân Mobile',
      VALORANT: 'Valorant',
      TFT: 'ĐTCL',
      CS2: 'CS2',
    };
    const rawGame = String(params.gameCode || 'LOL').toUpperCase().trim();
    const gameDisplay = gameMap[rawGame] || rawGame || 'Game';
    const serviceDisplay = String(params.serviceType || 'Cày thuê')
      .replace(/_/g, ' ')
      .replace(/-/g, ' ')
      .trim();
    const customerName = customer?.username || 'Khách hàng';

    if (booster.email) {
      void this.mailService
        .sendBoosterPingEmail({
          boosterEmail: booster.email,
          boosterName: booster.username || 'Booster',
          customerName,
          gameName: gameDisplay,
          serviceName: serviceDisplay,
        })
        .catch(() => {});
    }

    void this.notificationsService
      .notifyUser({
        userId: params.boosterId,
        title: `Khách hàng @${customerName} đang chờ bạn!`,
        message: `Khách hàng đang ở trang đặt đơn ${gameDisplay} (${serviceDisplay}) và vừa ping bạn. Mở web ngay để chuyển sang Đã sẵn sàng!`,
        type: 'ORDER_UPDATE',
        variant: 'warning',
        link: '/booster/jobs',
      })
      .catch(() => {});

    return {
      success: true,
      alreadyOnline: false,
      remainingPings: Math.max(0, BOOSTER_PING_MAX_COUNT - entry.count),
      maxPings: BOOSTER_PING_MAX_COUNT,
      cooldownSeconds: BOOSTER_PING_COOLDOWN_MS / 1000,
      message: `Đã gửi ping tới Booster @${booster.username} qua Email & Thông báo!`,
    };
  }

  async getBoosterById(idOrUsername: string): Promise<any> {
    const raw = decodeURIComponent(idOrUsername || '').trim();
    const cleanUsername = raw.replace(/^@+/, '');

    const orConditions: any[] = [
      { username: { $regex: new RegExp(`^@?${cleanUsername}$`, 'i') } },
      { 'booster_info.ingame_name': { $regex: new RegExp(`^${cleanUsername}$`, 'i') } },
    ];

    if (Types.ObjectId.isValid(raw)) {
      orConditions.push({ _id: new Types.ObjectId(raw) });
    }
    if (Types.ObjectId.isValid(cleanUsername)) {
      orConditions.push({ _id: new Types.ObjectId(cleanUsername) });
    }

    const query = { $or: orConditions };

    const user = await this.userModel.findOne(query).select('-password_hash').lean();
    if (!user) throw new NotFoundException('Không tìm thấy Booster');

    const [profile, application, completedOrdersCount, reviews, relatedBoosters, ordersLast30Days, likesCount] =
      await Promise.all([
        this.boosterProfileModel.findOne({ userId: user._id }).lean(),
        this.boosterAppModel.findOne({ userId: user._id }).lean(),
        this.orderModel.countDocuments({ boosterId: user._id, status: OrderStatus.COMPLETED }),
        this.orderModel
          .find({ boosterId: user._id, status: OrderStatus.COMPLETED, rating: { $exists: true } })
          .populate('customerId', 'username profile.avatar')
          .sort({ createdAt: -1 })
          .limit(10)
          .lean(),
        this.userModel
          .find({ role: UserRole.BOOSTER, _id: { $ne: user._id } })
          .select('username profile booster_info')
          .limit(6)
          .lean(),
        this.orderModel
          .find({
            boosterId: user._id,
            status: OrderStatus.COMPLETED,
            updatedAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
          })
          .select('match_history')
          .lean(),
        this.userModel.countDocuments({ bookmarks: user._id }),
      ]);

    const rawBoosterInfo = user.booster_info || (profile as any)?.booster_info || {};
    const existingSettings = rawBoosterInfo.service_settings || {};

    // Đảm bảo luôn có service_settings và options hợp lệ để frontend hiển thị mượt mà
    const mergedSettings = {
      ...DEFAULT_SERVICE_SETTINGS,
      ...existingSettings,
      options: {
        ...DEFAULT_SERVICE_SETTINGS.options,
        ...(existingSettings.options || {}),
      },
      rankPrices: {
        ...DEFAULT_SERVICE_SETTINGS.rankPrices,
        ...(existingSettings.rankPrices || {}),
      },
    };

    const boosterInfo = {
      ...rawBoosterInfo,
      service_settings: mergedSettings,
    };

    const realAvatar = user.profile?.avatar || (profile as any)?.avatar || user.avatar || '';
    const realDisplayName = (profile as any)?.displayName || (user as any)?.displayName || user.username;

    const booster = {
      ...user,
      ...profile,
      avatar: realAvatar,
      displayName: realDisplayName,
      booster_info: boosterInfo,
      service_settings: mergedSettings,
      addonsConfig: existingSettings.addonsConfig || existingSettings.standardConfig?.addonsConfig,
      profile: user.profile || profile,
      currentRank:
        user.booster_info?.currentRank ||
        (profile as any)?.currentRank ||
        (profile as any)?.games?.find((g: any) => g.ranks?.length > 1 && g.ranks[1] && g.ranks[1] !== 'N/A')?.ranks?.[1] ||
        (profile as any)?.games?.find((g: any) => g.ranks?.length > 0 && g.ranks[0] && g.ranks[0] !== 'N/A')?.ranks?.[0] ||
        (application as any)?.currentRank ||
        'Cao Thủ',
      highestRank:
        user.booster_info?.highestRank ||
        (profile as any)?.highestRank ||
        (profile as any)?.games?.find((g: any) => g.ranks?.length > 0 && g.ranks[0] && g.ranks[0] !== 'N/A')?.ranks?.[0] ||
        (application as any)?.highestRank ||
        'Thách Đấu',
      performanceScore: (profile as any)?.performanceScore || user.booster_info?.performanceScore || 85,
      tier: (profile as any)?.tier || user.booster_info?.tier || 'DIAMOND',
      tierName: (profile as any)?.tierName || user.booster_info?.tierName || 'Diamond',
      completed_orders: completedOrdersCount,
      rating: (() => {
        if (reviews && reviews.length > 0) {
          const validReviews = reviews.filter(
            (r: any) =>
              typeof r.rating?.stars === 'number' ||
              typeof r.rating?.rating === 'number' ||
              typeof r.rating === 'number',
          );
          if (validReviews.length > 0) {
            const sum = validReviews.reduce(
              (acc: number, r: any) => acc + (r.rating?.stars ?? r.rating?.rating ?? r.rating ?? 5),
              0,
            );
            return Math.round((sum / validReviews.length) * 10) / 10;
          }
        }
        if (typeof user.booster_info?.rating === 'number' && user.booster_info.rating > 0) {
          return user.booster_info.rating;
        }
        if (typeof (profile as any)?.rating === 'number' && (profile as any).rating > 0) {
          return (profile as any).rating;
        }
        return 5.0;
      })(),
      bio: user.booster_info?.bio || (profile as any)?.bio || '',
      isReady: user.booster_info?.isReady ?? true,
      likes_count: likesCount || 0,
      favoritesCount: likesCount || 0,
    };

    let wins = 0;
    let losses = 0;
    const winRateTrendData: number[] = [];
    let cumulativeWins = 0;
    let cumulativeTotal = 0;

    if (ordersLast30Days) {
      for (const order of ordersLast30Days as any[]) {
        if (order.match_history && Array.isArray(order.match_history)) {
          for (const match of order.match_history) {
            cumulativeTotal++;
            if (match.result === 'WIN') {
              wins++;
              cumulativeWins++;
            }
            if (match.result === 'LOSS') losses++;
            winRateTrendData.push(Math.round((cumulativeWins / cumulativeTotal) * 100));
          }
        }
      }
    }

    const totalGames = wins + losses;
    const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;

    return {
      success: true,
      booster,
      boosterData: booster,
      user: {
        ...user,
        avatar: realAvatar,
        displayName: realDisplayName,
      },
      profile,
      reviews: reviews || [],
      relatedBoosters: relatedBoosters || [],
      stats: {
        wins,
        losses,
        winRate,
        winRateTrendData,
      },
    };
  }

}
