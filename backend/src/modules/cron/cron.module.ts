import { Module } from '@nestjs/common';
import { CronService } from './cron.service';
import { CronController } from './cron.controller';
import { WebhooksModule } from '../webhooks/webhooks.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { FinanceV2Module } from '../finance-v2/finance-v2.module';

@Module({
  imports: [WebhooksModule, NotificationsModule, FinanceV2Module],
  controllers: [CronController],
  providers: [CronService],
  exports: [CronService],
})
export class CronModule {}


