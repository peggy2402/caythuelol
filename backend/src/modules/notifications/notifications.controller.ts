import { Controller, Get, Post, Delete, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { ExpoPushService } from '../../common/expo-push.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ReqUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Notifications')
@Controller('notifications')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class NotificationsController {
  constructor(
    private notificationsService: NotificationsService,
    private expoPushService: ExpoPushService,
  ) {}

  @Post('push-token')
  @ApiOperation({ summary: 'Register Expo Push Notification token for mobile app (LEORANK GG)' })
  async registerPushToken(
    @ReqUser() user: any,
    @Body() body: { token: string; platform?: 'ios' | 'android' | 'web'; deviceName?: string },
  ) {
    return this.expoPushService.registerToken(user.userId, body);
  }

  @Delete('push-token')
  @ApiOperation({ summary: 'Unregister Expo Push Notification token on logout' })
  async unregisterPushToken(@ReqUser() user: any, @Body() body: { token: string }) {
    return this.expoPushService.unregisterToken(user.userId, body?.token);
  }

  @Get()
  @ApiOperation({ summary: 'Get current user notifications and unread count (paginated)' })
  async getNotifications(
    @ReqUser() user: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('filter') filter?: string,
  ) {
    return this.notificationsService.getUserNotifications(user.userId, {
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 10,
      filter: filter === 'unread' ? 'unread' : 'all',
    });
  }

  @Patch()
  @ApiOperation({ summary: 'Mark all notifications as read' })
  async markAllAsRead(@ReqUser() user: any) {
    return this.notificationsService.markAllAsRead(user.userId);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark specific notification as read' })
  async markOneAsRead(@ReqUser() user: any, @Param('id') id: string) {
    return this.notificationsService.markOneAsRead(user.userId, id);
  }
}
