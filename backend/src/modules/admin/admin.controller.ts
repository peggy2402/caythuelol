import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { AiBlogResearchService } from '../blogs/ai-blog-research.service';
import { AdminSecurityService } from './services/admin-security.service';
import { AdminBoosterInactivityService } from './services/admin-booster-inactivity.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ReqUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../database/schemas/User';
import { getClientIp } from '../../common/utils/ip.util';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.STAFF)
@ApiBearerAuth()
export class AdminController {
  constructor(
    private adminService: AdminService,
    private aiBlogResearchService: AiBlogResearchService,
    private adminSecurityService: AdminSecurityService,
    private adminBoosterInactivityService: AdminBoosterInactivityService,
  ) {}

  @Roles(UserRole.ADMIN)
  @Get('stats')
  @ApiOperation({ summary: 'Get global admin dashboard statistics' })
  async getStats(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<any> {
    return this.adminService.getStats(startDate, endDate);
  }

  @Roles(UserRole.ADMIN)
  @Get('financial-reset/preview')
  @ApiOperation({ summary: 'Dry-run preview for full financial & test data reset' })
  async previewFinancialReset(): Promise<any> {
    return this.adminService.previewFinancialReset();
  }

  @Roles(UserRole.ADMIN)
  @Post('financial-reset/execute')
  @ApiOperation({ summary: 'Execute full financial reset to 0 VND (ADMIN only)' })
  async executeFinancialReset(
    @Body('confirmPhrase') confirmPhrase: string,
    @ReqUser() admin?: any,
    @Req() req?: any,
  ): Promise<any> {
    return this.adminService.executeFinancialReset(confirmPhrase, admin?.userId, req);
  }

  @Roles(UserRole.ADMIN)
  @Get('rankings/top100')
  @ApiOperation({ summary: 'Get Top 100 customers or boosters rankings' })
  async getTop100Rankings(
    @Query('type') type: 'customers' | 'boosters' = 'customers',
    @Query('sortBy') sortBy = 'spent',
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<any> {
    return this.adminService.getTop100Rankings(type, sortBy, startDate, endDate);
  }

  @Roles(UserRole.ADMIN)
  @Get('expenses')
  @ApiOperation({ summary: 'List operating expenses (OPEX)' })
  async listOperatingExpenses(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('category') category?: string,
  ): Promise<any> {
    return this.adminService.listOperatingExpenses(startDate, endDate, category);
  }

  @Roles(UserRole.ADMIN)
  @Post('expenses')
  @ApiOperation({ summary: 'Create an operating expense entry' })
  async createOperatingExpense(
    @Body() body: any,
    @ReqUser() admin?: any,
  ): Promise<any> {
    return this.adminService.createOperatingExpense(body, admin?.userId);
  }

  @Roles(UserRole.ADMIN)
  @Delete('expenses/:id')
  @ApiOperation({ summary: 'Delete an operating expense entry' })
  async deleteOperatingExpense(@Param('id') id: string): Promise<any> {
    return this.adminService.deleteOperatingExpense(id);
  }

  @Roles(UserRole.ADMIN)
  @Patch('tax-config')
  @ApiOperation({ summary: 'Update tax estimation config for admin dashboard' })
  async updateTaxConfig(@Body() body: any): Promise<any> {
    return this.adminService.updateTaxConfig(body);
  }

  // 1. Quản lý Người dùng & Booster
  @Get('users')
  @ApiOperation({ summary: 'List all users with pagination and optional date filter' })
  async listUsers(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<any> {
    return this.adminService.listUsers(
      Number(page || 1),
      Number(limit || 20),
      search,
      startDate,
      endDate,
    );
  }

  @Get('users/:id')
  @ApiOperation({ summary: 'Get detailed user info by id' })
  async getUserById(@Param('id') id: string): Promise<any> {
    return this.adminService.getUserById(id);
  }

  @Get('users/:id/stats')
  @ApiOperation({ summary: 'Get user transactions & orders statistics' })
  async getUserStats(@Param('id') id: string): Promise<any> {
    return this.adminService.getUserStats(id);
  }

  @Patch('users/:id/ban')
  @ApiOperation({ summary: 'Ban or unban a user with duration and reason' })
  async toggleBan(
    @Param('id') userId: string,
    @Body('isBanned') isBanned: boolean,
    @Body('durationHours') durationHours?: number,
    @Body('bannedUntil') bannedUntil?: string,
    @Body('reason') reason?: string,
  ) {
    return this.adminService.toggleBanUser(userId, isBanned, { durationHours, bannedUntil, reason });
  }

  @Roles(UserRole.ADMIN)
  @Patch('users/:id/test-account')
  @ApiOperation({ summary: 'Toggle Sandbox Test Account flag for a user (isolates from ledger & public bots)' })
  async toggleTestAccount(
    @Param('id') userId: string,
    @Body('isTestAccount') isTestAccount: boolean,
  ) {
    return this.adminService.toggleTestAccount(userId, isTestAccount);
  }

  @Roles(UserRole.ADMIN)
  @Post('users/:id/balance')
  @ApiOperation({ summary: 'Admin manually adjust wallet balance' })
  async adjustBalance(
    @Param('id') userId: string,
    @Body('amount') amount: number,
    @Body('type') type?: 'ADD' | 'SUBTRACT',
    @Body('reason') reason?: string,
    @Body('note') note?: string,
    @ReqUser() admin?: any,
    @Req() req?: any,
  ) {
    return this.adminService.adjustBalance(userId, amount, type, reason || note, admin?.userId, req);
  }

  @Get('boosters')
  @ApiOperation({ summary: 'List boosters or booster applications' })
  async getBoosters(@Query() query: any): Promise<any> {
    return this.adminService.getBoosters(query);
  }

  @Patch('boosters/:id')
  @ApiOperation({ summary: 'Update booster application status (approve/reject)' })
  async updateBoosterApplication(
    @Param('id') id: string,
    @Body('status') status: 'approved' | 'rejected',
    @Body('note') note?: string,
  ): Promise<any> {
    if (status === 'approved') {
      return this.adminService.approveBooster(id);
    } else {
      return this.adminService.rejectBooster(id, note);
    }
  }

  @Roles(UserRole.ADMIN)
  @Post('boosters/demote')
  @ApiOperation({ summary: 'Demote booster to customer' })
  async demoteBooster(
    @Body('userId') userId: string,
    @Body('reason') reason?: string,
  ): Promise<any> {
    return this.adminService.demoteBooster(userId, reason);
  }

  @Roles(UserRole.ADMIN)
  @Post('boosters/create')
  @ApiOperation({ summary: 'Admin create or promote user to booster' })
  async createBooster(@Body() body: any): Promise<any> {
    return this.adminService.createBooster(body);
  }

  @Roles(UserRole.ADMIN)
  @Patch('boosters/:id/profile')
  @ApiOperation({ summary: 'Admin edit booster profile information' })
  async editBoosterProfile(
    @Param('id') userId: string,
    @Body() body: any,
  ): Promise<any> {
    return this.adminService.editBoosterProfile(userId, body);
  }

  @Get('boosters/applications')
  @ApiOperation({ summary: 'List booster onboarding applications' })
  async listApplications() {
    return this.adminService.listBoosterApplications();
  }

  @Post('boosters/applications/:id/approve')
  @ApiOperation({ summary: 'Approve booster application' })
  async approveBooster(@Param('id') appId: string) {
    return this.adminService.approveBooster(appId);
  }

  @Post('boosters/applications/:id/reject')
  @ApiOperation({ summary: 'Reject booster application' })
  async rejectBooster(@Param('id') appId: string, @Body('note') note?: string) {
    return this.adminService.rejectBooster(appId, note);
  }

  // 2. Quản lý Đơn hàng
  @Get('orders')
  @ApiOperation({ summary: 'List orders with pagination & filters' })
  async getOrders(@Query() query: any): Promise<any> {
    return this.adminService.getOrders(query);
  }

  // 3. Quản lý Bài viết (Blogs) & AI Auto-Research
  @Get('blogs/ai/config')
  @ApiOperation({ summary: 'Get AI Auto-Blog daily research & publishing config' })
  async getAiBlogConfig(): Promise<any> {
    const config = await this.aiBlogResearchService.getAutoConfig();
    return { success: true, config };
  }

  @Put('blogs/ai/config')
  @ApiOperation({ summary: 'Update AI Auto-Blog config' })
  async updateAiBlogConfig(@Body() dto: any): Promise<any> {
    const config = await this.aiBlogResearchService.updateAutoConfig(dto);
    return { success: true, config };
  }

  @Get('blogs/ai/trending')
  @ApiOperation({ summary: 'Research real trending gaming news & keywords from verified RSS feeds' })
  async getAiTrendingTopics(@Query('keyword') keyword?: string): Promise<any> {
    const data = await this.aiBlogResearchService.researchTrendingGamingTopics(keyword);
    return { success: true, ...data };
  }

  @Post('blogs/ai/generate')
  @ApiOperation({ summary: 'Generate and publish/draft a fact-checked gaming blog post with AI' })
  async generateAiBlogPost(@Body() body: any, @ReqUser() user: any): Promise<any> {
    return this.aiBlogResearchService.generateAndPublishPost({
      topicTitle: body?.topicTitle,
      sourceUrl: body?.sourceUrl,
      sourceName: body?.sourceName,
      gameTag: body?.gameTag,
      publishImmediately: body?.publishImmediately !== false,
      authorId: user.userId,
    });
  }

  @Post('blogs/ai/replace-10-gaming')
  @ApiOperation({ summary: 'Replace all existing blog posts with 10 verified gaming articles' })
  async replaceWith10GamingPosts(@ReqUser() user: any): Promise<any> {
    return this.aiBlogResearchService.replaceWith10GamingPosts(user.userId);
  }

  @Get('blogs')
  @ApiOperation({ summary: 'List all blogs for admin CMS' })
  async getBlogs(): Promise<any> {
    return this.adminService.getBlogs();
  }

  @Post('blogs')
  @ApiOperation({ summary: 'Create new blog post' })
  async createBlog(@Body() dto: any, @ReqUser() user: any): Promise<any> {
    return this.adminService.createBlog(dto, user.userId);
  }

  @Put('blogs/:id')
  @ApiOperation({ summary: 'Update blog post' })
  async updateBlog(@Param('id') id: string, @Body() dto: any): Promise<any> {
    return this.adminService.updateBlog(id, dto);
  }

  @Delete('blogs/:id')
  @ApiOperation({ summary: 'Delete blog post' })
  async deleteBlog(@Param('id') id: string): Promise<any> {
    return this.adminService.deleteBlog(id);
  }

  @Post('blogs/bulk')
  @ApiOperation({ summary: 'Bulk publish, unpublish or delete blogs' })
  async bulkUpdateBlogs(
    @Body() body: { ids: string[]; action: 'PUBLISH' | 'UNPUBLISH' | 'DELETE' },
  ): Promise<any> {
    return this.adminService.bulkUpdateBlogs(body?.ids || [], body?.action);
  }

  @Post('blogs/archive-old-ai')
  @ApiOperation({ summary: 'Archive old low-view AI-generated blogs (>90 days & <50 views)' })
  async archiveOldAiBlogs(
    @Body() body?: { days?: number; maxViews?: number },
  ): Promise<any> {
    return this.adminService.archiveOldAiBlogs(body?.days, body?.maxViews);
  }

  // 3b. Trung tâm Bảo mật & Kiểm tra Sức khỏe Website định kỳ
  @Roles(UserRole.ADMIN)
  @Get('security/overview')
  @ApiOperation({ summary: 'Get security health scan report & periodic maintenance checklist' })
  async getSecurityOverview(): Promise<any> {
    return this.adminSecurityService.getOverview();
  }

  @Roles(UserRole.ADMIN)
  @Post('security/scan')
  @ApiOperation({ summary: 'Run full security, malware/XSS, SSL headers & SEO health scan now' })
  async runSecurityScan(@ReqUser() user: any): Promise<any> {
    return this.adminSecurityService.runFullSecurityHealthScan(user?.username || 'admin');
  }

  @Roles(UserRole.ADMIN)
  @Post('security/checklist/:itemId/complete')
  @ApiOperation({ summary: 'Mark a periodic maintenance checklist item as completed' })
  async completeSecurityChecklistItem(
    @Param('itemId') itemId: string,
    @ReqUser() user: any,
  ): Promise<any> {
    return this.adminSecurityService.completeChecklistItem(itemId, user?.username || 'admin');
  }

  // 4. Quản lý Rút tiền (Withdrawals)
  @Get('withdrawals')
  @ApiOperation({ summary: 'List withdrawal requests' })
  async getWithdrawals(@Query() query: any): Promise<any> {
    return this.adminService.getWithdrawals(query);
  }

  @Post('withdrawals/action')
  @ApiOperation({ summary: 'Approve or reject a withdrawal request' })
  async handleWithdrawalAction(
    @Body() dto: any,
    @ReqUser() admin?: any,
    @Req() req?: any,
  ): Promise<any> {
    const res = await this.adminService.handleWithdrawalAction(dto);
    if (admin?.userId) {
      this.adminService.createAuditLog({
        actorId: admin.userId,
        action: 'WITHDRAWAL_ACTION',
        description: `${dto.action === 'APPROVE' ? 'Duyệt' : 'Từ chối'} yêu cầu rút tiền #${dto.withdrawalId || ''}`,
        metadata: dto,
        ipAddress: getClientIp(req),
      });
    }
    return res;
  }

  // 5. Quản lý Tiền cọc (Escrow Deposits)
  @Get('deposits')
  @ApiOperation({ summary: 'List held deposit orders' })
  async getDeposits(@Query('tab') tab?: string): Promise<any> {
    return this.adminService.getDeposits(tab);
  }

  // 6. Quản lý Giao dịch (Transactions)
  @Get('transactions')
  @ApiOperation({ summary: 'List platform transactions' })
  async getTransactions(@Query() query: any): Promise<any> {
    return this.adminService.getTransactions(query);
  }

  @Get('transactions/:id')
  @ApiOperation({ summary: 'Get transaction details' })
  async getTransactionById(@Param('id') id: string): Promise<any> {
    return this.adminService.getTransactionById(id);
  }

  @Post('transactions/reject')
  @ApiOperation({ summary: 'Reject a transaction' })
  async rejectTransaction(
    @Body('transactionId') id: string,
    @Body('reason') reason?: string,
    @ReqUser() admin?: any,
    @Req() req?: any,
  ): Promise<any> {
    const res = await this.adminService.rejectTransaction(id, reason);
    if (admin?.userId) {
      this.adminService.createAuditLog({
        actorId: admin.userId,
        action: 'REJECT_TRANSACTION',
        description: `Từ chối giao dịch #${id}: ${reason || 'Không hợp lệ'}`,
        metadata: { transactionId: id, reason },
        ipAddress: getClientIp(req),
      });
    }
    return res;
  }

  // 7. Nhật ký hệ thống (Audit Logs)
  @Get('audit-logs')
  @ApiOperation({ summary: 'Get platform audit logs' })
  async getAuditLogs(@Query('page') page?: number, @Query('limit') limit?: number): Promise<any> {
    return this.adminService.getAuditLogs(Number(page || 1), Number(limit || 20));
  }

  // 8. Quản lý Khiếu nại (Disputes)
  @Get('disputes')
  @ApiOperation({ summary: 'List order disputes' })
  async listDisputes(@Query('status') status?: string): Promise<any> {
    return this.adminService.getDisputes(status);
  }

  @Post('disputes/resolve')
  @ApiOperation({ summary: 'Resolve an order dispute' })
  async resolveDispute(
    @Body('orderId') orderId: string,
    @Body('decision') decision: 'REFUND_CUSTOMER' | 'PAY_BOOSTER' | 'RESUME' | 'REJECT_DISPUTE_REQUIRE_ACTION',
    @ReqUser() admin?: any,
    @Req() req?: any,
  ) {
    const res = await this.adminService.resolveDispute(orderId, decision);
    if (admin?.userId) {
      this.adminService.createAuditLog({
        actorId: admin.userId,
        action: 'RESOLVE_DISPUTE',
        description: `Xử lý khiếu nại đơn #${orderId}: ${decision}`,
        metadata: { orderId, decision },
        ipAddress: getClientIp(req),
      });
    }
    return res;
  }

  @Post('disputes/note')
  @ApiOperation({ summary: 'Update admin internal note for order dispute' })
  async updateDisputeNote(
    @Body('orderId') orderId: string,
    @Body('note') note: string,
  ): Promise<any> {
    return this.adminService.updateDisputeNote(orderId, note);
  }

  // 9. Cài đặt hệ thống (Settings)
  @Get('games-metrics')
  @ApiOperation({ summary: 'Get real orders, ratings and boosters statistics per game' })
  async getGameMetrics(): Promise<any> {
    return this.adminService.getGameMetrics();
  }

  @Get('settings')
  @ApiOperation({ summary: 'Get platform system settings list' })
  async getSettings(): Promise<any> {
    return this.adminService.getSettings();
  }

  @Post('settings')
  @ApiOperation({ summary: 'Update system setting' })
  async updateSetting(
    @Body('key') key: string,
    @Body('value') value: any,
    @Body('description') description?: string,
    @ReqUser() admin?: any,
    @Req() req?: any,
  ): Promise<any> {
    const res = await this.adminService.updateSetting(key, value, description);
    if (admin?.userId) {
      this.adminService.createAuditLog({
        actorId: admin.userId,
        action: 'UPDATE_SETTING',
        description: `Cập nhật cấu hình [${key}]${description ? ` - ${description}` : ''}`,
        metadata: { key, value },
        ipAddress: getClientIp(req),
      });
    }
    return res;
  }

  @Put('settings')
  @ApiOperation({ summary: 'Update system setting (PUT)' })
  async updateSettingPut(
    @Body('key') key: string,
    @Body('value') value: any,
    @Body('description') description?: string,
    @ReqUser() admin?: any,
    @Req() req?: any,
  ): Promise<any> {
    const res = await this.adminService.updateSetting(key, value, description);
    if (admin?.userId) {
      this.adminService.createAuditLog({
        actorId: admin.userId,
        action: 'UPDATE_SETTING',
        description: `Cập nhật cấu hình [${key}]${description ? ` - ${description}` : ''}`,
        metadata: { key, value },
        ipAddress: getClientIp(req),
      });
    }
    return res;
  }

  @Roles(UserRole.ADMIN)
  @ApiTags('Riot Games')
  @Get('settings/riot')
  @ApiOperation({ summary: 'Lấy cấu hình Riot API Key hiện tại (Admin)' })
  async getRiotKey(): Promise<any> {
    return this.adminService.getRiotKey();
  }

  @Roles(UserRole.ADMIN)
  @ApiTags('Riot Games')
  @Post('settings/riot')
  @ApiOperation({ summary: 'Cập nhật Riot Games API Key (Admin)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        apiKey: {
          type: 'string',
          example: 'RGAPI-12345678-abcd-ef01-2345-6789abcdef01',
          description: 'Riot Games API Key (Development key 24h hoặc Production Key)',
        },
      },
      required: ['apiKey'],
    },
  })
  async saveRiotKey(
    @Body('apiKey') apiKey: string,
    @ReqUser() admin?: any,
    @Req() req?: any,
  ): Promise<any> {
    const res = await this.adminService.saveRiotKey(apiKey);
    if (admin?.userId) {
      this.adminService.createAuditLog({
        actorId: admin.userId,
        action: 'UPDATE_RIOT_KEY',
        description: 'Cập nhật Riot Games API Key',
        ipAddress: getClientIp(req),
      });
    }
    return res;
  }

  @Roles(UserRole.ADMIN)
  @ApiTags('Valorant')
  @Get('settings/valorant')
  @ApiOperation({ summary: 'Lấy cấu hình Valorant HenrikDev API Key hiện tại (Admin)' })
  async getValorantKey(): Promise<any> {
    return this.adminService.getValorantKey();
  }

  @Roles(UserRole.ADMIN)
  @ApiTags('Valorant')
  @Post('settings/valorant')
  @ApiOperation({ summary: 'Cập nhật Valorant HenrikDev API Key (Admin)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        apiKey: {
          type: 'string',
          example: 'HDEV-EXAMPLE-OOOO-ZZZ-YYY-XXXX',
          description: 'HenrikDev Valorant API Key',
        },
      },
      required: ['apiKey'],
    },
  })
  async saveValorantKey(
    @Body('apiKey') apiKey: string,
    @ReqUser() admin?: any,
    @Req() req?: any,
  ): Promise<any> {
    const res = await this.adminService.saveValorantKey(apiKey);
    if (admin?.userId) {
      this.adminService.createAuditLog({
        actorId: admin.userId,
        action: 'UPDATE_VALORANT_KEY',
        description: 'Cập nhật Valorant HenrikDev API Key',
        ipAddress: getClientIp(req),
      });
    }
    return res;
  }

  @Roles(UserRole.ADMIN)
  @Get('settings/discord')
  @ApiOperation({ summary: 'Lấy cấu hình Discord Bot & Webhook hiện tại (Admin)' })
  async getDiscordConfig(): Promise<any> {
    return this.adminService.getDiscordConfig();
  }

  @Roles(UserRole.ADMIN)
  @Post('settings/discord')
  @ApiOperation({ summary: 'Lưu cấu hình Discord Bot & Webhook vào DB (Admin)' })
  async saveDiscordConfig(
    @Body() body: any,
    @ReqUser() admin?: any,
    @Req() req?: any,
  ): Promise<any> {
    const res = await this.adminService.saveDiscordConfig(body);
    if (admin?.userId) {
      this.adminService.createAuditLog({
        actorId: admin.userId,
        action: 'UPDATE_DISCORD_CONFIG',
        description: 'Cập nhật cấu hình Discord Bot & Webhook',
        ipAddress: getClientIp(req),
      }).catch(() => {});
    }
    return res;
  }

  @Roles(UserRole.ADMIN)
  @Post('settings/discord/test')
  @ApiOperation({ summary: 'Kiểm tra kết nối Discord Bot & Server ID (Admin)' })
  async testDiscordBotConnection(@Body() body?: { botToken?: string; guildId?: string }): Promise<any> {
    return this.adminService.testDiscordBotConnection(body);
  }

  // --- QUẢN LÝ NHÂN VIÊN (STAFF & PERMISSIONS) ---

  @Roles(UserRole.ADMIN)
  @Get('staffs')
  @ApiOperation({ summary: 'List all staff members and admins' })
  async listStaffs(@Query('search') search?: string): Promise<any> {
    return this.adminService.listStaffs(search);
  }

  @Roles(UserRole.ADMIN)
  @Post('staffs')
  @ApiOperation({ summary: 'Assign staff role to user or create new staff' })
  async assignStaff(@Body() body: any): Promise<any> {
    return this.adminService.assignStaff(body);
  }

  @Roles(UserRole.ADMIN)
  @Patch('staffs/:userId/permissions')
  @ApiOperation({ summary: 'Update staff member permissions' })
  async updateStaffPermissions(
    @Param('userId') userId: string,
    @Body('permissions') permissions: string[],
  ): Promise<any> {
    return this.adminService.updateStaffPermissions(userId, permissions);
  }

  @Roles(UserRole.ADMIN)
  @Post('staffs/:userId/remove')
  @ApiOperation({ summary: 'Revoke staff role and revert to customer' })
  async removeStaff(@Param('userId') userId: string): Promise<any> {
    return this.adminService.removeStaff(userId);
  }

  // 17. Quản lý TrafficPeak Integration
  @Get('traffic/summary')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Get TrafficPeak account summary & projects' })
  async getTrafficSummary(): Promise<any> {
    return this.adminService.getTrafficSummary();
  }

  @Post('traffic/projects')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a new TrafficPeak campaign project' })
  async createTrafficProject(@Body() body: any): Promise<any> {
    return this.adminService.createTrafficProject(body);
  }

  @Post('traffic/keywords')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Add SERP keywords to TrafficPeak project' })
  async addTrafficKeywords(@Body() body: any): Promise<any> {
    return this.adminService.addTrafficKeywords(body);
  }

  // 18. Quản lý Sự Kiện & Gửi Email Broadcast Toàn Sàn
  @Get('events')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Lấy toàn bộ danh sách sự kiện (Admin)' })
  async getAdminEvents(): Promise<any> {
    return this.adminService.getAdminEvents();
  }

  @Post('events')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Cập nhật danh mục sự kiện vào Database MongoDB (Admin)' })
  async saveAdminEvents(@Body('events') events: any[], @ReqUser() admin?: any, @Req() req?: any): Promise<any> {
    const res = await this.adminService.saveAdminEvents(events);
    if (admin?.userId) {
      this.adminService.createAuditLog({
        actorId: admin.userId,
        action: 'UPDATE_PLATFORM_EVENTS',
        description: `Cập nhật danh sách ${events?.length || 0} sự kiện trên hệ thống`,
        ipAddress: getClientIp(req),
      });
    }
    return res;
  }

  @Post('events/:eventId/toggle')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Bật / Tắt sự kiện kèm phát động gửi Email & Thông báo hệ thống LeoRank' })
  async toggleAdminEventStatus(
    @Param('eventId') eventId: string,
    @Body() body: { status?: 'ACTIVE' | 'ENDED' | 'UPCOMING'; notifyUsers?: boolean },
    @ReqUser() admin?: any,
    @Req() req?: any,
  ): Promise<any> {
    const res = await this.adminService.toggleAdminEventStatus(eventId, body || {});
    if (admin?.userId) {
      this.adminService.createAuditLog({
        actorId: admin.userId,
        action: 'TOGGLE_PLATFORM_EVENT',
        description: `${res.event?.status === 'ACTIVE' ? 'Bật' : 'Tắt'} sự kiện "${res.event?.title || eventId}"${body?.notifyUsers === false ? ' (không gửi thông báo)' : ' + phát động gửi Email & Thông báo LeoRank'}`,
        ipAddress: getClientIp(req),
      });
    }
    return res;
  }

  @Post('events/broadcast')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Gửi Email & Thông báo broadcast sự kiện tới toàn bộ khách hàng' })
  async broadcastEvent(
    @Body()
    body: {
      eventId?: string;
      title: string;
      description: string;
      rules?: string;
      bannerUrl?: string;
      ctaLink?: string;
      eventStatus?: string;
      triggerAction?: 'ACTIVATED' | 'PAUSED' | 'BROADCAST';
    },
    @ReqUser() admin?: any,
    @Req() req?: any,
  ): Promise<any> {
    const res = await this.adminService.broadcastEventEmail(body);
    if (admin?.userId) {
      this.adminService.createAuditLog({
        actorId: admin.userId,
        action: 'BROADCAST_EVENT_EMAIL',
        description: `Gửi email & thông báo LeoRank cho sự kiện "${body.title}" (${body.eventStatus || 'ACTIVE'})`,
        ipAddress: getClientIp(req),
      });
    }
    return res;
  }

  // 19. Cảnh báo & Khóa tạm thời Booster lâu ngày không hoạt động (quản lý trong /admin/auto-dispatch)
  @Get('boosters/inactivity')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Danh sách Booster & cấu hình cảnh báo / khóa tạm thời khi không hoạt động' })
  async getBoosterInactivityOverview(
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('game') game?: string,
    @Query('includeTest') includeTest?: string,
  ): Promise<any> {
    return this.adminBoosterInactivityService.getOverview({
      status,
      search,
      game,
      includeTest,
    });
  }

  @Put('boosters/inactivity/config')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Bật/Tắt & cập nhật thời gian không hoạt động, thời gian chờ phản hồi và quy tắc khóa tạm' })
  async updateBoosterInactivityConfig(
    @Body() body: any,
    @ReqUser() admin?: any,
    @Req() req?: any,
  ): Promise<any> {
    const res = await this.adminBoosterInactivityService.updateConfig(body);
    if (admin?.userId) {
      this.adminService
        .createAuditLog({
          actorId: admin.userId,
          action: 'UPDATE_BOOSTER_INACTIVITY_CONFIG',
          description: `${res.config.enabled ? 'BẬT' : 'TẮT'} cảnh báo Booster không hoạt động (${res.config.inactivityValue} ${res.config.inactivityUnit === 'MONTHS' ? 'tháng' : 'ngày'}, chờ phản hồi ${res.config.responseWindowDays} ngày)`,
          ipAddress: getClientIp(req),
        })
        .catch(() => {});
    }
    return res;
  }

  @Post('boosters/inactivity/scan')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Quét toàn bộ Booster: gửi cảnh báo quá hạn và khóa tạm tài khoản quá hạn phản hồi' })
  async scanBoosterInactivity(
    @ReqUser() admin?: any,
    @Req() req?: any,
  ): Promise<any> {
    const res = await this.adminBoosterInactivityService.runInactivityScan('MANUAL');
    if (admin?.userId) {
      this.adminService
        .createAuditLog({
          actorId: admin.userId,
          action: 'SCAN_BOOSTER_INACTIVITY',
          description: `Quét Booster không hoạt động: cảnh báo ${res.warnedCount || 0}, khóa tạm ${res.lockedCount || 0}`,
          ipAddress: getClientIp(req),
        })
        .catch(() => {});
    }
    return res;
  }

  @Post('boosters/inactivity/:boosterId/warn')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Gửi cảnh báo (In-App & Email) cho 1 Booster và bắt đầu đếm ngược phản hồi' })
  async warnSingleBooster(
    @Param('boosterId') boosterId: string,
    @Body() body?: { customNote?: string },
    @ReqUser() admin?: any,
    @Req() req?: any,
  ): Promise<any> {
    const res = await this.adminBoosterInactivityService.warnSingleBooster(boosterId, {
      force: true,
      customNote: body?.customNote,
    });
    if (admin?.userId) {
      this.adminService
        .createAuditLog({
          actorId: admin.userId,
          action: 'WARN_INACTIVE_BOOSTER',
          description: res.message,
          ipAddress: getClientIp(req),
        })
        .catch(() => {});
    }
    return { success: res.sent, ...res };
  }

  @Post('boosters/inactivity/:boosterId/lock')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Khóa tạm thời thủ công 1 tài khoản Booster quá hạn phản hồi' })
  async lockInactiveBooster(
    @Param('boosterId') boosterId: string,
    @Body() body?: { customReason?: string },
    @ReqUser() admin?: any,
    @Req() req?: any,
  ): Promise<any> {
    const res = await this.adminBoosterInactivityService.lockBoosterTemporarily(boosterId, {
      customReason: body?.customReason,
    });
    if (admin?.userId) {
      this.adminService
        .createAuditLog({
          actorId: admin.userId,
          action: 'TEMP_LOCK_INACTIVE_BOOSTER',
          description: res.message,
          ipAddress: getClientIp(req),
        })
        .catch(() => {});
    }
    return { success: res.locked, ...res };
  }

  @Post('boosters/inactivity/:boosterId/unlock')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Mở khóa tạm thời tài khoản Booster' })
  async unlockInactiveBooster(
    @Param('boosterId') boosterId: string,
    @ReqUser() admin?: any,
    @Req() req?: any,
  ): Promise<any> {
    const res = await this.adminBoosterInactivityService.unlockBooster(boosterId);
    if (admin?.userId) {
      this.adminService
        .createAuditLog({
          actorId: admin.userId,
          action: 'UNLOCK_INACTIVE_BOOSTER',
          description: res.message,
          ipAddress: getClientIp(req),
        })
        .catch(() => {});
    }
    return res;
  }
}


