import { Module } from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { LoyaltyModule } from '../loyalty/loyalty.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { BlogsModule } from '../blogs/blogs.module';
import { AdminAnalyticsService } from './services/admin-analytics.service';
import { AdminFinanceService } from './services/admin-finance.service';
import { AdminUsersService } from './services/admin-users.service';
import { AdminDisputesService } from './services/admin-disputes.service';
import { AdminCmsService } from './services/admin-cms.service';

@Module({
  imports: [LoyaltyModule, NotificationsModule, BlogsModule],
  controllers: [AdminController],
  providers: [
    AdminCmsService,
    AdminAnalyticsService,
    AdminFinanceService,
    AdminUsersService,
    AdminDisputesService,
    AdminService,
  ],
  exports: [AdminService],
})
export class AdminModule {}
