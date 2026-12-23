import { Module } from '@nestjs/common';
import { WebhooksService } from './webhooks.service';
import { TelegramWebhookService } from './telegram-webhook.service';
import { WebhooksController } from './webhooks.controller';
import { ChatModule } from '../chat/chat.module';
import { FinanceV2Module } from '../finance-v2/finance-v2.module';

@Module({
  imports: [ChatModule, FinanceV2Module],
  controllers: [WebhooksController],
  providers: [WebhooksService, TelegramWebhookService],
  exports: [WebhooksService, TelegramWebhookService],
})
export class WebhooksModule {}

