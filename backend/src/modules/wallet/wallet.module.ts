import { Module } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { WalletController, TransactionsController } from './wallet.controller';
import { WebhooksModule } from '../webhooks/webhooks.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [WebhooksModule, NotificationsModule],
  controllers: [WalletController, TransactionsController],
  providers: [WalletService],
  exports: [WalletService],
})
export class WalletModule { }

