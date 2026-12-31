import { Module } from '@nestjs/common';
import { FinanceV2Controller } from './finance-v2.controller';
import { FinanceV2Service } from './finance-v2.service';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  controllers: [FinanceV2Controller],
  providers: [FinanceV2Service],
  exports: [FinanceV2Service],
})
export class FinanceV2Module {}
