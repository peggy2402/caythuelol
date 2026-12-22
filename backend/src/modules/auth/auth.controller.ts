import {
  Controller,
  Post,
  Body,
  Get,
  Query,
  Res,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { Response, Request } from 'express';

import { AuthService } from './auth.service';
import { DesktopService } from '../desktop/desktop.service';
import { SessionService } from '../session/session.service';
import { RegisterDto } from './dto/register.dto';
import {
  LoginDto,
  RefreshTokenDto,
  VerifyOtpDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  ChangePasswordDto,
  VerifyDeviceOtpDto,
  ResendDeviceOtpDto,
  DenyDeviceOtpDto,
} from './dto/auth.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { Public } from '../../common/decorators/public.decorator';
import { ReqUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private desktopService: DesktopService,
    private sessionService: SessionService,
  ) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Register a new user' })
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    // 1. Xóa sạch mọi cookie token cũ nếu có trước khi đăng ký
    res.clearCookie('token', { path: '/' });
    res.clearCookie('token', { path: '/', domain: '.leorankgg.vn' });
    res.clearCookie('token', { path: '/', domain: '.leorank.site' });

    const result = await this.authService.register(dto);
    res.cookie('verification_email', dto.email.trim().toLowerCase(), {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 15 * 60 * 1000,
      path: '/',
      sameSite: 'lax',
    });
    return result;
  }

  @Public()
  @Post('login')
  @ApiOperation({ summary: 'Login with username/email and password' })
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const clientMeta = {
      userAgent: String(req.headers['user-agent'] || ''),
      ip: String(req.headers['x-forwarded-for'] || req.ip || ''),
    };
    const result = await this.authService.login(dto, clientMeta);

    if ((result as any).requireVerification) {
      res.clearCookie('token', { path: '/' });
      res.clearCookie('token', { path: '/', domain: '.leorankgg.vn' });
      res.clearCookie('token', { path: '/', domain: '.leorank.site' });
      res.cookie('verification_email', (result as any).email, {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 15 * 60 * 1000,
        path: '/',
        sameSite: 'lax',
      });
      return result;
    }

    if ((result as any).requireDeviceOtp) {
      res.clearCookie('token', { path: '/' });
      res.clearCookie('token', { path: '/', domain: '.leorankgg.vn' });
      res.clearCookie('token', { path: '/', domain: '.leorank.site' });
      return result;
    }

    const { sessionId, ...publicResult } = result as any;

    // Ứng dụng native (Desktop / Mobile): cấp Access Token ngắn hạn (có kèm sid) + Refresh Token xoay vòng
    if (dto.clientType && publicResult.user) {
      const pair = await this.sessionService.issueTokenPair(publicResult.user, {
        clientType: dto.clientType === 'mobile' ? 'MOBILE' : 'DESKTOP',
        rememberMe: dto.rememberMe !== false,
        deviceUuid: dto.deviceUuid,
        userAgent: String(req.headers['user-agent'] || ''),
        ip: String(req.ip || ''),
        sessionId,
      });
      return { ...publicResult, ...pair };
    }

    const cookieMaxAge = dto.rememberMe === false 
      ? 24 * 60 * 60 * 1000 // 1 ngày nếu không chọn Ghi nhớ đăng nhập
      : 30 * 24 * 60 * 60 * 1000; // 30 ngày nếu chọn Ghi nhớ đăng nhập

    res.cookie('token', publicResult.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: cookieMaxAge,
      path: '/',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    });
    return publicResult;
  }

  @Public()
  @Post('login/verify-device')
  @ApiOperation({ summary: 'Xác thực mã OTP 6 số khi đăng nhập trên thiết bị mới (đá phiên thiết bị cũ)' })
  async verifyDeviceLogin(
    @Body() dto: VerifyDeviceOtpDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const clientMeta = {
      userAgent: String(req.headers['user-agent'] || ''),
      ip: String(req.headers['x-forwarded-for'] || req.ip || ''),
    };
    const result = await this.authService.verifyDeviceLoginOtp(dto, clientMeta);

    const { sessionId, ...publicResult } = result as any;

    if (dto.clientType && publicResult.user) {
      const pair = await this.sessionService.issueTokenPair(publicResult.user, {
        clientType: dto.clientType === 'mobile' ? 'MOBILE' : 'DESKTOP',
        rememberMe: dto.rememberMe !== false,
        deviceUuid: dto.deviceUuid,
        userAgent: clientMeta.userAgent,
        ip: clientMeta.ip,
        sessionId,
      });
      return { ...publicResult, ...pair };
    }

    const cookieMaxAge =
      dto.rememberMe === false
        ? 24 * 60 * 60 * 1000
        : 30 * 24 * 60 * 60 * 1000;

    res.cookie('token', publicResult.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: cookieMaxAge,
      path: '/',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    });
    return publicResult;
  }

  @Public()
  @Post('login/device-otp/resend')
  @ApiOperation({ summary: 'Gửi lại mã OTP thiết bị mới (hoặc chuyển sang gửi qua Email dự phòng)' })
  async resendDeviceOtp(@Body() dto: ResendDeviceOtpDto, @Req() req: Request) {
    return this.authService.resendDeviceLoginOtp(dto, {
      userAgent: String(req.headers['user-agent'] || ''),
      ip: String(req.headers['x-forwarded-for'] || req.ip || ''),
    });
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('login/deny-device')
  @ApiOperation({ summary: 'Từ chối yêu cầu đăng nhập từ thiết bị lạ (gọi từ thiết bị đang hoạt động)' })
  async denyDeviceLogin(@ReqUser() user: any, @Body() dto: DenyDeviceOtpDto) {
    return this.authService.denyDeviceLoginOtp(String(user?.userId || ''), dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('login/pending-device-otp')
  @ApiOperation({ summary: 'Lấy yêu cầu OTP thiết bị mới đang chờ (chỉ dành cho đúng phiên thiết bị cũ đang hoạt động)' })
  async getPendingDeviceOtp(@ReqUser() user: any) {
    return this.authService.getPendingDeviceLoginOtp(
      String(user?.userId || ''),
      user?.sid || null,
    );
  }

  @Public()
  @Post('token/refresh')
  @ApiOperation({ summary: 'Đổi Refresh Token lấy cặp token mới (xoay vòng, dùng 1 lần) cho Desktop/Mobile' })
  async refreshToken(@Body() dto: RefreshTokenDto, @Req() req: Request) {
    return this.sessionService.refresh(dto.refreshToken, {
      userAgent: String(req.headers['user-agent'] || ''),
      ip: String(req.ip || ''),
    });
  }

  @Public()
  @Post('token/logout')
  @ApiOperation({ summary: 'Đăng xuất native: thu hồi toàn bộ chuỗi Refresh Token của thiết bị' })
  async nativeLogout(@Body() dto: RefreshTokenDto) {
    return this.sessionService.logout(dto.refreshToken);
  }

  @Public()
  @Post('verify')
  @ApiOperation({ summary: 'Verify OTP code' })
  async verifyOtp(@Body() dto: VerifyOtpDto, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.verifyOtp(dto);
    res.cookie('token', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    });
    res.clearCookie('verification_email');
    return result;
  }

  @Public()
  @Post('resend')
  @ApiOperation({ summary: 'Resend OTP code' })
  async resendOtp(@Body('email') email: string) {
    return this.authService.resendOtp(email);
  }

  @Public()
  @Post('forgot-password')
  @ApiOperation({ summary: 'Request OTP for password reset' })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @Public()
  @Post('reset-password')
  @ApiOperation({ summary: 'Reset password with OTP' })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('change-password')
  @ApiOperation({ summary: 'Change password (authenticated)' })
  async changePassword(@ReqUser() user: any, @Body() dto: ChangePasswordDto) {
    return this.authService.changePassword(user.userId, dto);
  }

  @Public()
  @Get('google')
  @ApiOperation({ summary: 'Initiate Google OAuth login redirect' })
  async googleAuth(@Res() res: Response) {
    const googleClientId = process.env.GOOGLE_CLIENT_ID;
    const redirectUri = `${process.env.API_URL || 'https://api.leorankgg.vn'}/api/auth/google/callback`;

    const params = new URLSearchParams({
      client_id: googleClientId || '',
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'email profile',
      access_type: 'offline',
      prompt: 'consent',
    });

    return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  }

  @Public()
  @Get('google/callback')
  @ApiOperation({ summary: 'Google OAuth callback handler' })
  async googleCallback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const frontendUrl = process.env.FRONTEND_URL || 'https://www.leorankgg.vn';
    const redirectUri = `${process.env.API_URL || 'https://api.leorankgg.vn'}/api/auth/google/callback`;
    const isDesktopFlow = typeof state === 'string' && state.startsWith('desktop:');
    const desktopState = isDesktopFlow ? state.slice('desktop:'.length).trim() : '';

    try {
      const { token, user } = await this.authService.googleAuthCallback(code, redirectUri);

      if (isDesktopFlow && desktopState) {
        const handoff = await this.desktopService.completeGoogleAuthSession(
          desktopState,
          String(user._id),
        );
        return res.redirect(
          `${frontendUrl}/desktop-auth-success?code=${encodeURIComponent(handoff.exchangeCode)}&state=${encodeURIComponent(handoff.state)}`,
        );
      }

      res.cookie('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: '/',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      });
      const userPayload = {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        wallet_balance: user.wallet_balance || 0,
        profile: user.profile || {},
        listEventJoined: (user as any).listEventJoined || [],
      };
      const userEncoded = encodeURIComponent(JSON.stringify(userPayload));
      return res.redirect(`${frontendUrl}/google-callback?token=${token}&user=${userEncoded}`);
    } catch (err: any) {
      const errorMsg =
        err?.response?.data?.error_description ||
        err?.response?.data?.error ||
        err?.message ||
        'GoogleAuthFailed';
      console.error('[Google OAuth Callback Error]:', err?.response?.data || err?.message || err);

      if (isDesktopFlow && desktopState) {
        await this.desktopService
          .failGoogleAuthSession(desktopState, 'Không thể xác thực tài khoản Google.')
          .catch(() => undefined);
        return res.redirect(
          `${frontendUrl}/desktop-auth-success?error=${encodeURIComponent('GoogleAuthFailed')}`,
        );
      }

      return res.redirect(`${frontendUrl}/login?error=GoogleAuthFailed&reason=${encodeURIComponent(errorMsg)}`);
    }
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('logout')
  @ApiOperation({ summary: 'Logout and clear cookies' })
  async logout(@ReqUser() user: any, @Res({ passthrough: true }) res: Response) {
    await this.authService.logoutSession(String(user?.userId || ''), user?.sid || null);
    res.clearCookie('token', { path: '/' });
    res.clearCookie('token', { path: '/', domain: '.leorankgg.vn' });
    res.clearCookie('token', { path: '/', domain: '.leorank.site' });
    return { success: true, message: 'Đăng xuất thành công' };
  }
}

