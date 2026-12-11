import {
  Controller,
  Get,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Request, Response } from 'express';
import * as jwt from 'jsonwebtoken';
import axios from 'axios';

import { IUser } from '../../database/schemas/User';
import { DiscordService } from '../../common/discord.service';
import { encryptSecret } from '../../common/utils/crypto.util';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { Public } from '../../common/decorators/public.decorator';
import { ReqUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Discord OAuth2')
@Controller('auth/discord')
export class DiscordAuthController {
  private readonly logger = new Logger(DiscordAuthController.name);

  constructor(
    @InjectModel('User') private readonly userModel: Model<IUser>,
    private readonly discordService: DiscordService,
  ) {}

  private resolveSiteOrigin(req: Request): string {
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').trim();
    if (host.includes('localhost') || host.includes('127.0.0.1')) {
      return `http://${host}`;
    }
    const envUrl = (process.env.FRONTEND_URL || process.env.NEXT_PUBLIC_APP_URL || '')
      .trim()
      .replace(/\/+$/, '');
    // Chuẩn hóa về canonical domain https://www.leorank.site để khớp tuyệt đối với Discord OAuth2 Redirect URI
    if (!envUrl || envUrl === 'https://leorank.site' || envUrl === 'http://leorank.site') {
      return 'https://www.leorank.site';
    }
    return envUrl;
  }

  private sanitizeReturnTo(raw?: string): string {
    if (!raw || typeof raw !== 'string') return '/profile';
    const trimmed = raw.trim();
    if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/profile';
    return trimmed;
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('status')
  @ApiOperation({ summary: 'Get current user Discord OAuth2 connection status' })
  async getStatus(@ReqUser() reqUser: any) {
    const [cfg, user] = await Promise.all([
      this.discordService.getOAuthConfig(),
      this.userModel.findById(reqUser.userId).select('profile').lean(),
    ]);
    const oauth = (user as any)?.profile?.discord_oauth;
    const oauthConfigured = Boolean(cfg.clientId && cfg.clientSecret);
    const botConfigured = Boolean(cfg.botToken && cfg.guildId);
    return {
      configured: oauthConfigured || botConfigured,
      oauthConfigured,
      botConfigured,
      connected: Boolean(oauth?.discord_user_id),
      discordUserId: oauth?.discord_user_id || null,
      username: oauth?.username || (user as any)?.profile?.discord_id || null,
      globalName: oauth?.global_name || null,
      avatar: oauth?.avatar || null,
      connectedAt: oauth?.connected_at || null,
    };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('link-code')
  @ApiOperation({ summary: 'Generate 6-digit code to link Discord directly via /link Slash Command in Discord App' })
  async generateLinkCode(@ReqUser() reqUser: any) {
    const user = await this.userModel.findById(reqUser.userId);
    if (!user) throw new BadRequestException('Không tìm thấy tài khoản');

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    if (!user.profile) user.profile = {};
    user.profile.discord_link_code = code;
    user.profile.discord_link_expires_at = expiresAt;
    user.markModified('profile');
    await user.save();

    const serverInviteUrl = await this.discordService.getOrCreateServerInviteUrl().catch(() => null);
    return {
      success: true,
      code,
      command: `/link ${code}`,
      expiresAt: expiresAt.toISOString(),
      serverInviteUrl,
    };
  }

  private async buildAuthorizeUrl(
    userId: string,
    returnTo: string | undefined,
    req: Request,
  ): Promise<string> {
    const cfg = await this.discordService.getOAuthConfig();
    if (!cfg.clientId || !cfg.clientSecret) {
      throw new BadRequestException(
        'Tính năng liên kết Discord tạm thời đang được bảo trì. Vui lòng thử lại sau ít phút.',
      );
    }

    const siteOrigin = this.resolveSiteOrigin(req);
    const redirectUri = `${siteOrigin}/api/auth/discord/callback`;
    const safeReturnTo = this.sanitizeReturnTo(returnTo);
    const jwtSecret = process.env.JWT_SECRET || 'leorank_fallback_secret';

    const state = jwt.sign(
      { userId, returnTo: safeReturnTo, purpose: 'discord_oauth' },
      jwtSecret,
      { expiresIn: '10m' },
    );

    const params = new URLSearchParams({
      client_id: cfg.clientId,
      response_type: 'code',
      redirect_uri: redirectUri,
      scope: 'identify guilds.join',
      state,
    });

    return `https://discord.com/oauth2/authorize?${params.toString()}`;
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('authorize-url')
  @ApiOperation({ summary: 'Return Discord OAuth2 authorize URL as JSON (safe with Bearer auth & Safari)' })
  async getAuthorizeUrl(
    @ReqUser() reqUser: any,
    @Query('returnTo') returnTo: string | undefined,
    @Req() req: Request,
  ) {
    const url = await this.buildAuthorizeUrl(reqUser.userId, returnTo, req);
    return { url };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('connect')
  @ApiOperation({ summary: 'Initiate Discord OAuth2 (identify + guilds.join)' })
  async connect(
    @ReqUser() reqUser: any,
    @Query('returnTo') returnTo: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const url = await this.buildAuthorizeUrl(reqUser.userId, returnTo, req);
    return res.redirect(url);
  }

  @Public()
  @Get('callback')
  @ApiOperation({ summary: 'Handle Discord OAuth2 callback, save encrypted tokens & auto-join LEORANK guild' })
  async callback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') oauthError: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const siteOrigin = this.resolveSiteOrigin(req);
    const fallbackUrl = `${siteOrigin}/profile`;

    if (oauthError || !code || !state) {
      return res.redirect(`${fallbackUrl}?discord_error=cancelled`);
    }

    let decoded: any;
    try {
      const jwtSecret = process.env.JWT_SECRET || 'leorank_fallback_secret';
      decoded = jwt.verify(state, jwtSecret);
      if (decoded?.purpose !== 'discord_oauth' || !decoded?.userId) {
        return res.redirect(`${fallbackUrl}?discord_error=invalid_state`);
      }
    } catch {
      return res.redirect(`${fallbackUrl}?discord_error=expired_state`);
    }

    const safeReturnTo = this.sanitizeReturnTo(decoded.returnTo);
    const returnBase = `${siteOrigin}${safeReturnTo}`;
    const sep = returnBase.includes('?') ? '&' : '?';

    const cfg = await this.discordService.getOAuthConfig();
    if (!cfg.clientId || !cfg.clientSecret) {
      return res.redirect(`${returnBase}${sep}discord_error=not_configured`);
    }

    try {
      const redirectUri = `${siteOrigin}/api/auth/discord/callback`;
      const tokenBody = new URLSearchParams({
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
      });

      const tokenRes = await axios.post(
        'https://discord.com/api/v10/oauth2/token',
        tokenBody.toString(),
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          timeout: 8000,
        },
      );

      const accessToken: string = tokenRes.data?.access_token;
      const refreshToken: string = tokenRes.data?.refresh_token || '';
      const expiresIn = Number(tokenRes.data?.expires_in || 604800);
      const scopes = String(tokenRes.data?.scope || 'identify guilds.join').split(/\s+/);

      if (!accessToken) {
        return res.redirect(`${returnBase}${sep}discord_error=token_failed`);
      }

      const meRes = await axios.get('https://discord.com/api/v10/users/@me', {
        headers: { Authorization: `Bearer ${accessToken}` },
        timeout: 6000,
      });

      const discordUserId = String(meRes.data?.id || '').trim();
      const discordUsername = String(meRes.data?.username || '').trim();
      const discordGlobalName = String(meRes.data?.global_name || discordUsername).trim();
      const avatarHash = meRes.data?.avatar;
      const discordAvatar = avatarHash
        ? `https://cdn.discordapp.com/avatars/${discordUserId}/${avatarHash}.png`
        : '';

      if (!discordUserId) {
        return res.redirect(`${returnBase}${sep}discord_error=profile_failed`);
      }

      const user = await this.userModel.findById(decoded.userId);
      if (!user) {
        return res.redirect(`${returnBase}${sep}discord_error=user_not_found`);
      }

      if (!user.profile) {
        user.profile = {};
      }
      user.profile.discord_id = discordUsername;
      user.profile.discord_oauth = {
        discord_user_id: discordUserId,
        username: discordUsername,
        global_name: discordGlobalName,
        avatar: discordAvatar,
        access_token_enc: encryptSecret(accessToken),
        refresh_token_enc: refreshToken ? encryptSecret(refreshToken) : undefined,
        expires_at: new Date(Date.now() + expiresIn * 1000),
        connected_at: new Date(),
        scopes,
      };
      user.markModified('profile');
      await user.save();

      // Tự động đưa vào Server LEORANK và gán Role Customer / Booster ngay lập tức
      const roleType = user.role === 'BOOSTER' ? 'BOOSTER' : 'CUSTOMER';
      await this.discordService
        .ensureUserInGuild({
          discordUserId,
          accessToken,
          roleType,
        })
        .catch(() => {});

      return res.redirect(`${returnBase}${sep}discord_connected=1`);
    } catch (err: any) {
      this.logger.warn(
        `Discord OAuth callback failed: ${err?.response?.data?.error_description || err?.message}`,
      );
      return res.redirect(`${returnBase}${sep}discord_error=oauth_failed`);
    }
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('disconnect')
  @ApiOperation({ summary: 'Disconnect Discord OAuth2 from current account' })
  async disconnect(@ReqUser() reqUser: any) {
    const user = await this.userModel.findById(reqUser.userId);
    if (!user) throw new BadRequestException('Không tìm thấy tài khoản');
    if (user.profile) {
      user.profile.discord_oauth = undefined;
      user.markModified('profile');
      await user.save();
    }
    return { success: true, message: 'Đã ngắt kết nối tài khoản Discord.' };
  }
}
