import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../database/schemas/User';
import { AutoDispatchService } from './services/auto-dispatch.service';
import { AutoDispatchConfig } from './services/auto-dispatch-engine';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class AutoDispatchController {
  constructor(private readonly autoDispatchService: AutoDispatchService) {}

  // ==================== BOOSTER ENDPOINTS ====================

  @Get('auto-dispatch/me')
  @Roles(UserRole.BOOSTER, UserRole.ADMIN)
  getMyDashboard(@Req() req: any) {
    return this.autoDispatchService.getBoosterDashboard(req.user.userId);
  }

  @Patch('auto-dispatch/toggle')
  @Roles(UserRole.BOOSTER, UserRole.ADMIN)
  toggleAutoAccept(@Req() req: any, @Body() body: { enabled: boolean }) {
    return this.autoDispatchService.toggleAutoAccept(req.user.userId, Boolean(body.enabled));
  }

  @Post('auto-dispatch/heartbeat')
  @Roles(UserRole.BOOSTER, UserRole.ADMIN)
  heartbeat(@Req() req: any) {
    return this.autoDispatchService.recordHeartbeat(req.user.userId);
  }

  @Get('auto-dispatch/market')
  @Roles(UserRole.BOOSTER, UserRole.ADMIN)
  getManualMarket(@Req() req: any) {
    return this.autoDispatchService.getManualEligibleOrders(req.user.userId);
  }

  @Post('auto-dispatch/market/:orderId/claim')
  @Roles(UserRole.BOOSTER, UserRole.ADMIN)
  claimManualOrder(@Req() req: any, @Param('orderId') orderId: string) {
    return this.autoDispatchService.claimOrderManually(req.user.userId, orderId);
  }

  @Post('auto-dispatch/offers/:orderId/respond')
  @Roles(UserRole.BOOSTER, UserRole.ADMIN)
  respondOffer(
    @Req() req: any,
    @Param('orderId') orderId: string,
    @Body() body: { action: 'ACCEPT' | 'REJECT'; reason?: string },
  ) {
    return this.autoDispatchService.respondToOffer(
      req.user.userId,
      orderId,
      body.action,
      body.reason,
    );
  }

  // ==================== ADMIN ENDPOINTS ====================

  @Get('admin/auto-dispatch/config')
  @Roles(UserRole.ADMIN)
  getAdminConfig() {
    return this.autoDispatchService.getConfig();
  }

  @Put('admin/auto-dispatch/config')
  @Roles(UserRole.ADMIN)
  updateAdminConfig(@Body() body: Partial<AutoDispatchConfig>) {
    return this.autoDispatchService.updateConfig(body);
  }

  @Get('admin/auto-dispatch/overview')
  @Roles(UserRole.ADMIN)
  getAdminOverview() {
    return this.autoDispatchService.getAdminOverview();
  }

  @Post('admin/auto-dispatch/assign')
  @Roles(UserRole.ADMIN)
  adminAssign(@Body() body: { orderId: string; boosterId: string }) {
    return this.autoDispatchService.adminManualAssign(body.orderId, body.boosterId);
  }

  @Post('admin/auto-dispatch/excuse')
  @Roles(UserRole.ADMIN)
  adminExcuse(
    @Req() req: any,
    @Body() body: { orderId: string; boosterId: string },
  ) {
    return this.autoDispatchService.adminApproveExcuse(
      body.orderId,
      body.boosterId,
      req.user.userId,
    );
  }
}
