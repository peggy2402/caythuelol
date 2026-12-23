import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ScheduleModule } from '@nestjs/schedule';

import { AppController } from './app.controller';
import { DatabaseModule } from './database/database.module';
import { CommonModule } from './common/common.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { BoostersModule } from './modules/boosters/boosters.module';
import { OrdersModule } from './modules/orders/orders.module';
import { WalletModule } from './modules/wallet/wallet.module';
import { WebhooksModule } from './modules/webhooks/webhooks.module';
import { ChatModule } from './modules/chat/chat.module';
import { BlogsModule } from './modules/blogs/blogs.module';
import { AdminModule } from './modules/admin/admin.module';
import { CronModule } from './modules/cron/cron.module';
import { PublicModule } from './modules/public/public.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PricingModule } from './modules/pricing/pricing.module';
import { VipModule } from './modules/vip/vip.module';
import { LoyaltyModule } from './modules/loyalty/loyalty.module';
import { RankingModule } from './modules/ranking/ranking.module';
import { ActivityModule } from './modules/activity/activity.module';
import { DesktopModule } from './modules/desktop/desktop.module';
import { SpectatorModule } from './modules/spectator/spectator.module';
import { MarketingModule } from './modules/marketing/marketing.module';
import { FinanceV2Module } from './modules/finance-v2/finance-v2.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>('MONGODB_URI'),
        family: 4,
        serverSelectionTimeoutMS: 10000,
      }),
      inject: [ConfigService],
    }),
    // ENABLE_CRON=false (máy Development) => tắt toàn bộ Cron Job (tự hoàn tiền, tự hoàn thành đơn,
    // tự đăng bài mạng xã hội...) để không chạy trùng lặp với server Production trên Render.
    ...(process.env.ENABLE_CRON === 'false' ? [] : [ScheduleModule.forRoot()]),
    DatabaseModule,
    CommonModule,
    AuthModule,
    UsersModule,
    BoostersModule,
    OrdersModule,
    WalletModule,
    WebhooksModule,
    ChatModule,
    BlogsModule,
    AdminModule,
    CronModule,
    PublicModule,
    NotificationsModule,
    PricingModule,
    VipModule,
    LoyaltyModule,
    RankingModule,
    ActivityModule,
    DesktopModule,
    SpectatorModule,
    MarketingModule,
    FinanceV2Module,
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
