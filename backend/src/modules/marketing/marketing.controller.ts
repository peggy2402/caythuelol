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
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ReqUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../database/schemas/User';
import { MarketingService } from './marketing.service';
import { MarketingBotService } from './marketing-bot.service';

@ApiTags('Admin Marketing')
@Controller('admin/marketing')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@ApiBearerAuth()
export class MarketingController {
  constructor(
    private readonly marketingService: MarketingService,
    private readonly marketingBotService: MarketingBotService,
  ) {}

  @Get('channels')
  @ApiOperation({ summary: 'Get social channel connection status (masked)' })
  async getChannels() {
    return {
      success: true,
      channels: await this.marketingService.getChannelsStatus(),
    };
  }

  @Put('channels')
  @ApiOperation({ summary: 'Update encrypted social channel credentials' })
  async updateChannels(@Body() body: any) {
    return this.marketingService.updateChannels(body);
  }

  @Post('channels/:platform/test')
  @ApiOperation({ summary: 'Test live API connectivity for a social platform' })
  async testChannel(@Param('platform') platform: string) {
    return this.marketingService.testChannelConnection(platform);
  }

  // ==================== MULTI-ACCOUNT ENDPOINTS ====================

  @Get('accounts')
  @ApiOperation({ summary: 'List all connected social accounts (multi-account)' })
  async listAccounts() {
    return this.marketingService.listAccounts();
  }

  @Post('accounts')
  @ApiOperation({ summary: 'Add a new social account or Fanpage (AES-256 encrypted)' })
  async createAccount(@Body() body: any) {
    return this.marketingService.createAccount(body);
  }

  @Post('accounts/sync-facebook')
  @ApiOperation({ summary: 'Auto-import all Facebook Pages & linked Instagram accounts from 1 Facebook User Token' })
  async syncFacebookPages(@Body() body: any) {
    return this.marketingService.syncFacebookPages(body?.userAccessToken, body?.groupTag);
  }

  @Get('tiktok/oauth/config')
  @ApiOperation({ summary: 'Get TikTok OAuth App config (masked)' })
  async getTikTokOAuthConfig() {
    return this.marketingService.getTikTokOAuthConfig();
  }

  @Put('tiktok/oauth/config')
  @ApiOperation({ summary: 'Save TikTok OAuth Client Key & Client Secret (AES-256 encrypted)' })
  async saveTikTokOAuthConfig(@Body() body: any) {
    return this.marketingService.saveTikTokOAuthConfig(body);
  }

  @Post('tiktok/oauth/exchange')
  @ApiOperation({ summary: 'Exchange TikTok OAuth code for open_id, access_token & refresh_token and save account' })
  async exchangeTikTokOAuthCode(@Body() body: any) {
    return this.marketingService.exchangeTikTokOAuthCode(body);
  }

  @Get('threads/oauth/config')
  @ApiOperation({ summary: 'Get Threads OAuth App config (masked)' })
  async getThreadsOAuthConfig() {
    return this.marketingService.getThreadsOAuthConfig();
  }

  @Put('threads/oauth/config')
  @ApiOperation({ summary: 'Save Threads OAuth App ID & App Secret (AES-256 encrypted)' })
  async saveThreadsOAuthConfig(@Body() body: any) {
    return this.marketingService.saveThreadsOAuthConfig(body);
  }

  @Post('threads/oauth/exchange')
  @ApiOperation({ summary: 'Exchange Threads OAuth code for 60-day long-lived token & save account' })
  async exchangeThreadsOAuthCode(@Body() body: any) {
    return this.marketingService.exchangeThreadsOAuthCode(body);
  }

  @Get('youtube/oauth/config')
  @ApiOperation({ summary: 'Get YouTube OAuth App config (masked)' })
  async getYouTubeOAuthConfig() {
    return this.marketingService.getYouTubeOAuthConfig();
  }

  @Put('youtube/oauth/config')
  @ApiOperation({ summary: 'Save YouTube OAuth Client ID & Client Secret (AES-256 encrypted)' })
  async saveYouTubeOAuthConfig(@Body() body: any) {
    return this.marketingService.saveYouTubeOAuthConfig(body);
  }

  @Post('youtube/oauth/exchange')
  @ApiOperation({ summary: 'Exchange Google OAuth code for YouTube channel tokens & save account' })
  async exchangeYouTubeOAuthCode(@Body() body: any) {
    return this.marketingService.exchangeYouTubeOAuthCode(body);
  }

  @Post('accounts/:id/test')
  @ApiOperation({ summary: 'Test live API connectivity for a specific social account' })
  async testAccount(@Param('id') id: string) {
    return this.marketingService.testAccountConnection(id);
  }

  @Delete('accounts/:id')
  @ApiOperation({ summary: 'Delete a connected social account' })
  async deleteAccount(@Param('id') id: string) {
    return this.marketingService.deleteAccount(id);
  }

  @Post('upload-signature')
  @ApiOperation({ summary: 'Generate signed Cloudinary params for direct chunked browser upload' })
  async getUploadSignature(@Body() body: { resourceType?: 'video' | 'image'; format?: string }) {
    return this.marketingService.getUploadSignature(body);
  }

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 250 * 1024 * 1024 },
    }),
  )
  @ApiOperation({ summary: 'Upload marketing video (.mp4, .mov, .webm) or image to Cloudinary' })
  async uploadMedia(
    @UploadedFile() file: { buffer: Buffer; mimetype: string; size: number; originalname?: string },
  ) {
    return this.marketingService.uploadMedia(file);
  }

  @Get('posts')
  @ApiOperation({ summary: 'List scheduled and published social marketing posts' })
  async listPosts(@Query('status') status?: string) {
    return this.marketingService.listPosts(status);
  }

  @Post('posts')
  @ApiOperation({ summary: 'Create, schedule, or immediately publish a social post' })
  async createPost(@Body() body: any, @ReqUser() admin?: any) {
    return this.marketingService.createPost(body, admin?.userId);
  }

  @Patch('posts/:id')
  @ApiOperation({ summary: 'Update a draft or scheduled social post' })
  async updatePost(@Param('id') id: string, @Body() body: any) {
    return this.marketingService.updatePost(id, body);
  }

  @Delete('posts/:id')
  @ApiOperation({ summary: 'Delete a social post' })
  async deletePost(@Param('id') id: string) {
    return this.marketingService.deletePost(id);
  }

  @Post('posts/bulk-delete')
  @ApiOperation({ summary: 'Bulk delete social posts and clean up unused Cloudinary media' })
  async bulkDeletePosts(@Body() body: { ids?: string[] }) {
    return this.marketingService.bulkDeletePosts(body?.ids || []);
  }

  @Post('posts/:id/publish')
  @ApiOperation({ summary: 'Publish or retry failed platforms immediately' })
  async publishNow(@Param('id') id: string) {
    return this.marketingService.publishPostNow(id);
  }

  @Post('generate-script')
  @ApiOperation({ summary: 'Auto-generate 5-scene 35s video script + social caption (Gemini AI or Smart Generator)' })
  async generateScript(@Body() body: any) {
    return this.marketingService.generateMarketingScript(body || {});
  }

  @Post('tts')
  @ApiOperation({ summary: 'Generate Vietnamese AI Voice-Over (.mp3) using Microsoft Edge Neural TTS (Free)' })
  async generateVoiceOver(@Body() body: any) {
    return this.marketingService.generateVoiceOver(body || {});
  }

  // ==================== AUTO BOT (TELEGRAM / DISCORD / ZALO) ====================

  @Get('bot/config')
  @ApiOperation({ summary: 'Get Auto Bot configuration (masked secrets), live previews and recent dispatch logs' })
  async getBotConfig() {
    return this.marketingBotService.getBotConfig();
  }

  @Put('bot/config')
  @ApiOperation({ summary: 'Save Auto Bot schedule, templates and encrypted Telegram/Discord/Zalo credentials' })
  async saveBotConfig(@Body() body: any) {
    return this.marketingBotService.saveBotConfig(body);
  }

  @Get('bot/hot-services')
  @ApiOperation({ summary: 'Fetch active multi-game service pricing suggestions for Hot Pricing template' })
  async getBotHotServices() {
    return this.marketingBotService.getSuggestedHotServices();
  }

  @Post('bot/test')
  @ApiOperation({ summary: 'Send a live test message to Telegram, Discord or Zalo' })
  async testBotChannel(@Body() body: any) {
    return this.marketingBotService.testChannel(body || {});
  }

  @Post('bot/send-now')
  @ApiOperation({ summary: 'Immediately broadcast a specific template or next scheduled slot to active bot channels' })
  async sendBotNow(@Body() body: any) {
    return this.marketingBotService.sendNow({
      templateKey: body?.templateKey,
      channels: body?.channels,
      trigger: 'MANUAL',
    });
  }

  @Delete('bot/logs')
  @ApiOperation({ summary: 'Clear Auto Bot dispatch history logs' })
  async clearBotLogs() {
    return this.marketingBotService.clearLogs();
  }
}
