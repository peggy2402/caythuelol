import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Optional,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { IUser } from '../../database/schemas/User';
import {
  getCachedActiveSessionId,
  setCachedActiveSessionId,
} from '../utils/session-cache.util';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private jwtService: JwtService,
    @Optional() @InjectModel('User') private userModel?: Model<IUser>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException('Authentication token missing');
    }

    let payload: any;
    try {
      payload = await this.jwtService.verifyAsync(token, {
        secret: process.env.JWT_SECRET,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    if (payload.isEmailVerified === false) {
      throw new UnauthorizedException('Tài khoản chưa được kích hoạt. Vui lòng xác thực email.');
    }

    // Kiểm tra cơ chế đăng nhập 1 thiết bị duy nhất (Single-Device Session)
    const userId = String(payload.userId || payload._id || payload.sub || '');
    if (userId && this.userModel) {
      let activeSid: string | null = null;
      const cached = getCachedActiveSessionId(userId);
      if (cached.hit) {
        activeSid = cached.sid;
      } else {
        const userDoc = await this.userModel
          .findById(userId)
          .select('active_session_id')
          .lean();
        activeSid = (userDoc as any)?.active_session_id || null;
        setCachedActiveSessionId(userId, activeSid);
      }

      if (activeSid && payload.sid !== activeSid) {
        throw new UnauthorizedException({
          code: 'SESSION_REVOKED',
          message:
            'Tài khoản của bạn đã được đăng nhập trên một thiết bị khác. Vui lòng đăng nhập lại.',
        });
      }
    }

    request.user = payload;
    return true;
  }

  private extractToken(request: any): string | null {
    // 1. Check Bearer Authorization Header
    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }
    // 2. Check Cookie
    if (request.cookies && request.cookies.token) {
      return request.cookies.token;
    }
    return null;
  }
}

