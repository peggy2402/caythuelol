import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Req,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiConsumes, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { PublicService } from './public.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { DynamicEnvelope } from '../../common/interceptors/dynamic-envelope.interceptor';
import { TftCompsService } from './services/tft-comps.service';
import { Public } from '../../common/decorators/public.decorator';
import {
  RiotPlayerLookupDto,
  RiotMatchLookupDto,
  ValorantPlayerLookupDto,
  ValorantMatchLookupDto,
  GamePlayerLookupDto,
  GameMatchLookupDto,
} from './dto/riot.dto';

@ApiTags('Public & Utilities')
@Controller()
export class PublicController {
  constructor(
    private publicService: PublicService,
    private tftCompsService: TftCompsService,
  ) {}

  @Public()
  @Get('settings/public')
  @ApiOperation({ summary: 'Get public platform settings and bank info' })
  async getPublicSettings() {
    return this.publicService.getPublicSettings();
  }

  @Public()
  @Get('geo-locale')
  @ApiOperation({ summary: 'Detect client geo country & suggest locale' })
  async getGeoLocale(@Req() req: any) {
    return this.publicService.detectGeoLocale(req);
  }

  @Public()
  @Get('templates/services')
  @ApiOperation({ summary: 'Get standard service templates by gameCode' })
  async getServiceTemplates(@Query('gameCode') gameCode?: string) {
    return this.publicService.getServiceTemplates(gameCode || 'LOL');
  }

  @Public()
  @Get('templates/services/:slug')
  @ApiOperation({ summary: 'Get standard service template detail' })
  async getServiceTemplateDetail(
    @Param('slug') slug: string,
    @Query('gameCode') gameCode?: string,
  ) {
    return this.publicService.getServiceTemplateDetail(gameCode || 'LOL', slug);
  }

  @Public()
  @Get('champions/version')
  @ApiOperation({ summary: 'Get latest League of Legends Data Dragon patch version' })
  async getVersionChampions() {
    const version = await this.publicService.getLatestDDragonVersion();
    return { success: true, version };
  }

  @Public()
  @Get('champions/versions')
  @ApiOperation({ summary: 'Get list of League of Legends Data Dragon patch versions' })
  async getDDragonVersions() {
    const versions = await this.publicService.getDDragonVersions();
    return { success: true, versions, latest: versions[0] || '16.23.1' };
  }

  @Public()
  @DynamicEnvelope()
  @Get('champions')
  @ApiOperation({ summary: 'Get champions list by game (LOL, AOV/Liên Quân)' })
  @ApiQuery({ name: 'game', required: false, description: 'Game code: LOL, AOV, LIENQUAN' })
  @ApiQuery({ name: 'lang', required: false, description: 'Language code (e.g. vi_VN, en_US). Defaults to auto-detect by client IP' })
  @ApiQuery({ name: 'version', required: false, description: 'Riot patch version (e.g. 16.23.1). Defaults to latest' })
  async getChampions(
    @Req() req: any,
    @Query('game') game?: string,
    @Query('lang') lang?: string,
    @Query('version') version?: string,
  ) {
    const gameCode = (game || '').toUpperCase().trim();
    if (gameCode === 'AOV' || gameCode === 'LIENQUAN' || gameCode === 'LQ') {
      return this.publicService.getAovHeroes();
    }
    if (gameCode === 'VALORANT' || gameCode === 'VAL') {
      return this.publicService.getValorantAgents(lang);
    }
    let targetLang = lang;
    if (!targetLang) {
      // Tự động nhận diện ngôn ngữ theo IP: Việt Nam -> vi_VN, quốc tế -> en_US
      const geo = this.publicService.detectGeoLocale(req);
      targetLang = geo.country === 'VN' ? 'vi_VN' : 'en_US';
    }
    return this.publicService.getChampions(targetLang, version);
  }

  @Public()
  @Post('coupons/validate')
  @ApiOperation({ summary: 'Validate booster discount coupon' })
  async validateCoupon(
    @Body('code') code: string,
    @Body('boosterId') boosterId: string,
  ) {
    return this.publicService.validateCoupon(code, boosterId);
  }

  @Public()
  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiQuery({
    name: 'folder',
    required: false,
    description: 'Thư mục lưu trên Cloudinary (vd: booster-ranks, booster-bills, booster-contracts, order-proofs, chat, feedbacks...)',
  })
  @ApiOperation({
    summary: 'Upload image or contract PDF to Cloudinary',
    description:
      'Hỗ trợ truyền folder qua FormData field "folder" hoặc query "?folder=...". Hệ thống tự động phân loại thư mục theo từng module nghiệp vụ trên Cloudinary.',
  })
  async uploadFile(
    @UploadedFile() file: any,
    @Body('resource_type') resourceType?: 'auto' | 'raw' | 'image',
    @Body('folder') folderBody?: string,
    @Query('folder') folderQuery?: string,
  ) {
    if (!file) throw new BadRequestException('Không tìm thấy file tải lên');
    return this.publicService.uploadFileBuffer(
      file.buffer,
      file.originalname,
      resourceType || 'auto',
      folderBody || folderQuery,
      file.mimetype,
    );
  }

  // 1. Phí Rút tiền
  @Public()
  @Get('settings/withdraw-fee')
  @ApiOperation({ summary: 'Get current withdrawal fee' })
  async getWithdrawFee() {
    return this.publicService.getWithdrawFee();
  }

  @Public()
  @Post('settings/withdraw-fee')
  @ApiOperation({ summary: 'Update withdrawal fee' })
  async updateWithdrawFee(@Body('fee') fee: number) {
    return this.publicService.updateWithdrawFee(fee);
  }

  // 2. Phí Sàn
  @Public()
  @Get('settings/platform-fee')
  @ApiOperation({ summary: 'Get platform fee percent' })
  async getPlatformFee() {
    return this.publicService.getPlatformFee();
  }

  // 3. Cấu hình hệ thống công khai
  @Public()
  @Get('public/system-config')
  @ApiOperation({ summary: 'Get public system config (banner, maintenance)' })
  async getSystemConfig() {
    return this.publicService.getSystemConfig();
  }

  @Public()
  @Get('public/events')
  @ApiOperation({ summary: 'Lấy danh sách các sự kiện đang diễn ra (ACTIVE) trên trang chủ' })
  async getPublicEvents() {
    return this.publicService.getPublicEvents();
  }

  @Public()
  @Get('public/events/:eventId')
  @ApiOperation({ summary: 'Tra cứu chi tiết 1 sự kiện theo ID (hỗ trợ cả sự kiện đã tạm dừng khi mở từ thông báo)' })
  async getPublicEventById(@Param('eventId') eventId: string) {
    return this.publicService.getPublicEventById(eventId);
  }

  // 4. Form Liên hệ & Đánh giá
  @Public()
  @Post('contact')
  @ApiOperation({ summary: 'Submit contact message' })
  async submitContact(@Body() dto: any, @Req() req: any) {
    return this.publicService.submitContact(dto, req);
  }

  @Public()
  @Post('feedback')
  @ApiOperation({ summary: 'Submit customer feedback' })
  async submitFeedback(@Body() dto: any, @Req() req: any) {
    return this.publicService.submitFeedback(dto, req);
  }

  // 5. Thống kê Rank
  @Public()
  @Get('rank-stats')
  @ApiOperation({ summary: 'Get League rank statistics' })
  async getRankStats() {
    return this.publicService.getRankStats();
  }

  // 6. Riot Games Proxy
  @Public()
  @ApiTags('Riot Games')
  @Post('riot/player')
  @ApiOperation({
    summary: 'Tra cứu thông tin Rank & 20 trận gần nhất từ Riot Games',
    description: 'Truy vấn Riot Account-V1 & League-V4 để lấy Bậc Rank, LP và danh sách Match ID 20 trận gần nhất',
  })
  async getRiotPlayer(@Body() dto: RiotPlayerLookupDto) {
    return this.publicService.getRiotPlayer(dto);
  }

  @Public()
  @ApiTags('Riot Games')
  @Post('riot/match')
  @ApiOperation({
    summary: 'Tra cứu chi tiết trận đấu Riot Match V5',
    description: 'Truy vấn Riot Match-V5 & League-V4 theo matchId và targetName để lấy KDA, Tướng đã chơi, kết quả Thắng/Thua và Rank hiện tại',
  })
  async getRiotMatch(@Body() dto: RiotMatchLookupDto) {
    return this.publicService.getRiotMatch(dto);
  }

  // 7. Valorant Lookup Proxy
  @Public()
  @ApiTags('Valorant')
  @Post('valorant/player')
  @ApiOperation({
    summary: 'Tra cứu Rank & 20 trận gần nhất Valorant',
    description: 'Truy vấn dữ liệu MMR & lịch sử trận Competitive Valorant để lấy Bậc Rank, điểm RR và danh sách 20 trận gần nhất',
  })
  async getValorantPlayer(@Body() dto: ValorantPlayerLookupDto) {
    return this.publicService.lookupValorantPlayer(dto);
  }

  @Public()
  @ApiTags('Valorant')
  @Get('valorant/leaderboard-top')
  @ApiOperation({
    summary: 'Lấy mức RR của Top 1 Leaderboard Valorant theo khu vực (cache 30 phút)',
    description: 'Dùng làm giới hạn tối đa động (maxRR) cho gói Cày Điểm RR (Immortal 3 -> Radiant)',
  })
  async getValorantLeaderboardTop(@Query('server') server?: string) {
    const data = await this.publicService.getValorantLeaderboardTopRR(server);
    return { success: true, ...data };
  }

  @Public()
  @ApiTags('Valorant')
  @Post('valorant/match')
  @ApiOperation({
    summary: 'Tra cứu chi tiết trận đấu Valorant',
    description: 'Truy vấn dữ liệu chi tiết trận đấu Valorant theo matchId và targetName để lấy KDA, Đặc vụ (Agent), Điểm, kết quả Thắng/Thua',
  })
  async getValorantMatch(@Body() dto: ValorantMatchLookupDto) {
    return this.publicService.lookupValorantMatch(dto);
  }

  // 8. Unified Game Match & Player Lookup (Dùng chung cho mọi Game)
  @Public()
  @DynamicEnvelope()
  @ApiTags('Game Match Lookup')
  @Post('games/player')
  @ApiOperation({
    summary: 'Tra cứu Rank & Lịch sử trận đa năng (LOL, Valorant, TFT)',
    description: 'Tự động định tuyến tra cứu theo tựa game (Liên Minh Huyền Thoại, Valorant, TFT)',
  })
  async getUnifiedPlayer(@Body() dto: GamePlayerLookupDto) {
    return this.publicService.lookupUnifiedPlayer(dto);
  }

  @Public()
  @ApiTags('Game Match Lookup')
  @Get('games-overview')
  @ApiOperation({
    summary: 'Lấy thống kê thực tế & cấu hình hiển thị danh mục Game công khai',
  })
  async getGamesOverview() {
    return this.publicService.getGamesOverview();
  }

  @Public()
  @ApiTags('Game Match Lookup')
  @Post('games/match')
  @ApiOperation({
    summary: 'Tra cứu Chi tiết trận đấu đa năng (LOL, Valorant, TFT)',
    description: 'Tự động định tuyến theo game để bóc tách thông tin Tướng/Agent, KDA, Thắng/Thua chuẩn hóa',
  })
  async getUnifiedMatch(@Body() dto: GameMatchLookupDto) {
    return this.publicService.lookupUnifiedMatch(dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('tft/comps')
  @ApiOperation({
    summary: 'Lấy bảng xếp hạng các đội hình ĐTCL (TFT) hàng đầu từ MetaTFT (cache 30 phút)',
  })
  async getTftComps(
    @Query('queue') queue?: string,
    @Query('patch') patch?: string,
    @Query('days') days?: string,
    @Query('rank') rank?: string,
    @Query('server') server?: string,
    @Query('sort') sort?: string,
    @Query('sortDir') sortDir?: string,
    @Query('search') search?: string,
    @Query('limit') limit?: string,
  ) {
    return this.tftCompsService.getTopComps({
      queue,
      patch,
      days,
      rank,
      server,
      sort,
      sortDir,
      search,
      limit,
    });
  }
}

