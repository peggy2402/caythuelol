import { Module } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { LoyaltyModule } from '../loyalty/loyalty.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { BlogsModule } from '../blogs/blogs.module';
import { ChatModule } from '../chat/chat.module';
import { AdminAnalyticsService } from './services/admin-analytics.service';
import { AdminFinanceService } from './services/admin-finance.service';
import { AdminUsersService } from './services/admin-users.service';
import { AdminDisputesService } from './services/admin-disputes.service';
import { AdminCmsService } from './services/admin-cms.service';
import { AdminSecurityService } from './services/admin-security.service';
import { AdminBoosterInactivityService } from './services/admin-booster-inactivity.service';

@Module({
  imports: [LoyaltyModule, NotificationsModule, BlogsModule, ChatModule],
  controllers: [AdminController],
  providers: [
    AdminCmsService,
    AdminAnalyticsService,
    AdminFinanceService,
    AdminUsersService,
    AdminDisputesService,
    AdminSecurityService,
    AdminBoosterInactivityService,
    AdminService,
  ],
  exports: [AdminService, AdminBoosterInactivityService],
})
export class AdminModule {}
