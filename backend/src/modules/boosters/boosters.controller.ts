import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BoostersService } from './boosters.service';
import { AdminBoosterInactivityService } from '../admin/services/admin-booster-inactivity.service';
import { IOrder } from '../../database/schemas/Order';
import {
  COACHING_BUFFER_MINUTES,
  getBoosterCoachingBusySlots,
} from '../../common/utils/coaching-schedule.util';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ReqUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { DynamicEnvelope } from '../../common/interceptors/dynamic-envelope.interceptor';
import { IUser, UserRole } from '../../database/schemas/User';

@ApiTags('Boosters')
@Controller('boosters')
export class BoostersController {
  constructor(
    private boostersService: BoostersService,
    private boosterInactivityService: AdminBoosterInactivityService,
    @InjectModel('Order') private orderModel: Model<IOrder>,
    @InjectModel('User') private userModel: Model<IUser>,
  ) {}

  @Public()
  @DynamicEnvelope()
  @Get('marketplace/services')
  @ApiOperation({ summary: 'List marketplace services across all boosters' })
  async listMarketplaceServices(@Query() query: any) {
    return this.boostersService.listMarketplaceServices(query);
  }

  @Public()
  @Get('marketplace/services/:serviceId')
  @ApiOperation({ summary: 'Get marketplace service detail by ID' })
  async getServiceDetail(@Param('serviceId') serviceId: string) {
    return this.boostersService.getServiceDetail(serviceId);
  }

  @Public()
  @Get('service-types')
  @ApiOperation({ summary: 'Get available service templates for a game' })
  async getServiceTypes(@Query('gameCode') gameCode?: string) {
    return this.boostersService.getAvailableServiceTypes(gameCode);
  }

  @Public()
  @DynamicEnvelope()
  @Get()
  @ApiOperation({ summary: 'List boosters with filters & pagination' })
  async listBoosters(@Query() query: any) {
    return this.boostersService.listBoosters(query);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BOOSTER)
  @ApiBearerAuth()
  @Patch('availability')
  @ApiOperation({ summary: 'Toggle booster availability (isReady)' })
  async toggleAvailability(@ReqUser() user: any, @Body('isReady') isReady: boolean) {
    return this.boostersService.toggleAvailability(user.userId, isReady);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BOOSTER)
  @ApiBearerAuth()
  @Post('availability')
  @ApiOperation({ summary: 'Toggle booster availability (isReady) - alias for POST' })
  async toggleAvailabilityPost(@ReqUser() user: any, @Body('isReady') isReady: boolean) {
    return this.boostersService.toggleAvailability(user.userId, isReady);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BOOSTER)
  @ApiBearerAuth()
  @Get('market')
  @ApiOperation({ summary: 'Get job market available orders' })
  async getJobMarket(@ReqUser() user: any, @Query('countOnly') countOnly?: string) {
    const isCountOnly = countOnly === 'true' || countOnly === '1';
    return this.boostersService.getJobMarket(user.userId, isCountOnly);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BOOSTER)
  @ApiBearerAuth()
  @Post('jobs/:id/claim')
  @ApiOperation({ summary: 'Claim a public job from market (or submit quote for quote-based order)' })
  async claimJob(
    @Param('id') id: string,
    @ReqUser() user: any,
    @Body('quoteAmount') quoteAmount?: number,
    @Body('proposedTargetBadge') proposedTargetBadge?: string,
    @Body('quoteNote') quoteNote?: string,
  ) {
    return this.boostersService.claimJob(id, user.userId, quoteAmount, proposedTargetBadge, quoteNote);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BOOSTER)
  @ApiBearerAuth()
  @Post('jobs/:id/request-quote-revision')
  @ApiOperation({ summary: 'Request customer to revise inaccurate specs for a quote-based order' })
  async requestQuoteRevision(
    @Param('id') id: string,
    @ReqUser() user: any,
    @Body('reason') reason?: string,
  ) {
    return this.boostersService.requestQuoteRevision(id, user.userId, reason);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BOOSTER)
  @ApiBearerAuth()
  @Post('jobs/:id/withdraw-quote')
  @ApiOperation({ summary: 'Booster withdraws a submitted quote before customer pays' })
  async withdrawQuote(@Param('id') id: string, @ReqUser() user: any) {
    return this.boostersService.withdrawQuote(id, user.userId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BOOSTER)
  @ApiBearerAuth()
  @Get('my-orders')
  @ApiOperation({ summary: 'Get current booster orders' })
  async getMyOrders(@ReqUser() user: any, @Query('status') status?: string) {
    return this.boostersService.getMyOrders(user.userId, status);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BOOSTER)
  @ApiBearerAuth()
  @Get('services')
  @ApiOperation({ summary: 'Get booster service pricing settings' })
  async getServiceSettings(@ReqUser() user: any) {
    return this.boostersService.getServiceSettings(user.userId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BOOSTER)
  @ApiBearerAuth()
  @Patch('cosmetics')
  @ApiOperation({ summary: 'Update booster avatar frame, title, and decorative tags' })
  async updateCosmetics(
    @ReqUser() user: any,
    @Body() body: { avatarFrame?: string; equippedTitle?: string; equippedTags?: string[] },
  ) {
    return this.boostersService.updateCosmetics(user.userId, body || {});
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BOOSTER)
  @ApiBearerAuth()
  @Post('services')
  @ApiOperation({ summary: 'Update booster service pricing settings' })
  async saveServiceSettings(@ReqUser() user: any, @Body() body: any) {
    return this.boostersService.saveServiceSettings(user.userId, body);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BOOSTER)
  @ApiBearerAuth()
  @Post('generate-coupon')
  @ApiOperation({ summary: 'Generate unique booster coupon code' })
  async generateCouponCode(@ReqUser() user: any) {
    return this.boostersService.generateCouponCode(user.userId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BOOSTER)
  @ApiBearerAuth()
  @Get('stats')
  @ApiOperation({ summary: 'Get booster earnings and order stats' })
  async getStats(@ReqUser() user: any) {
    return this.boostersService.getStats(user.userId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BOOSTER)
  @ApiBearerAuth()
  @Get('inactivity-status')
  @ApiOperation({ summary: 'Kiểm tra trạng thái cảnh báo lâu ngày không nhận đơn của Booster hiện tại' })
  async getMyInactivityStatus(@ReqUser() user: any) {
    return this.boosterInactivityService.getMyInactivityStatus(user.userId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BOOSTER)
  @ApiBearerAuth()
  @Post('inactivity-status/acknowledge')
  @ApiOperation({ summary: 'Booster xác nhận đã đọc cảnh báo (tùy chọn bật lại Sẵn sàng nhận đơn)' })
  async acknowledgeInactivityWarning(
    @ReqUser() user: any,
    @Body('resumeReady') resumeReady?: boolean,
  ) {
    return this.boosterInactivityService.acknowledgeWarning(user.userId, Boolean(resumeReady));
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('my-application')
  @ApiOperation({ summary: 'Get current user booster application' })
  async getMyApplication(@ReqUser() user: any) {
    return this.boostersService.getMyApplication(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('payment-status')
  @ApiOperation({ summary: 'Get payment status of booster application' })
  async getPaymentStatus(@ReqUser() user: any) {
    return this.boostersService.getPaymentStatus(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('apply')
  @ApiOperation({ summary: 'Submit booster application' })
  async apply(@ReqUser() user: any, @Body() body: any) {
    return this.boostersService.apply(user.userId, body);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('become-booster')
  @ApiOperation({ summary: 'Register and upgrade role to BOOSTER' })
  async becomeBooster(@ReqUser() user: any, @Body() body: any) {
    return this.boostersService.becomeBooster(user.userId, body);
  }

  @Public()
  @Get(':id/coaching-busy-slots')
  @ApiOperation({ summary: 'Get busy Coaching time slots and working schedule for a Booster on a given GMT+7 date' })
  async getCoachingBusySlots(
    @Param('id') id: string,
    @Query('date') date?: string,
  ): Promise<any> {
    const [slots, boosterDoc] = await Promise.all([
      getBoosterCoachingBusySlots({
        orderModel: this.orderModel,
        boosterId: id,
        dateStr: date,
      }),
      /^[0-9a-fA-F]{24}$/.test(id)
        ? this.userModel
            .findById(id)
            .select('booster_info.service_settings.workingSchedule')
            .lean()
            .catch(() => null)
        : Promise.resolve(null),
    ]);
    const workingSchedule =
      (boosterDoc as any)?.booster_info?.service_settings?.workingSchedule || null;
    return {
      boosterId: id,
      date: date || null,
      bufferMinutes: COACHING_BUFFER_MINUTES,
      slots,
      workingSchedule,
    };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post(':id/ping')
  @ApiOperation({ summary: 'Ping an offline booster via Email & Push before checkout (rate-limited)' })
  async pingBooster(
    @ReqUser() user: any,
    @Param('id') boosterId: string,
    @Body() body: { gameCode?: string; serviceType?: string },
  ) {
    return this.boostersService.pingBooster({
      customerId: user.userId,
      boosterId,
      gameCode: body?.gameCode,
      serviceType: body?.serviceType,
    });
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get booster profile by ID or username' })
  async getBoosterById(@Param('id') id: string): Promise<any> {
    return this.boostersService.getBoosterById(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BOOSTER)
  @ApiBearerAuth()
  @Post('resign')
  @ApiOperation({ summary: 'Voluntarily resign booster role' })
  async resign(@ReqUser() user: any) {
    return this.boostersService.resign(user.userId);
  }
}

