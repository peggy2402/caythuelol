import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { UserRole } from '../../database/schemas/User';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const { user } = request;
    if (!user || !user.role) {
      throw new ForbiddenException('Access denied: User has no role assigned');
    }

    if (requiredRoles.includes(user.role)) {
      return true;
    }

    // Fallback kiểm tra role mới nhất trong DB (trường hợp Admin vừa thăng cấp CUSTOMER -> BOOSTER nhưng JWT cũ chưa refresh)
    const userId = user.userId || user._id || user.sub;
    if (userId && Types.ObjectId.isValid(String(userId))) {
      try {
        const dbUser = await this.connection
          .collection('users')
          .findOne(
            { _id: new Types.ObjectId(String(userId)) },
            { projection: { role: 1, isBanned: 1 } },
          );
        if (dbUser && !dbUser.isBanned && requiredRoles.includes(dbUser.role as UserRole)) {
          user.role = dbUser.role;
          return true;
        }
      } catch {
        // Ignore DB lookup errors and fall through to ForbiddenException
      }
    }

    throw new ForbiddenException(`Access denied: Requires role ${requiredRoles.join(' or ')}`);
  }
}

