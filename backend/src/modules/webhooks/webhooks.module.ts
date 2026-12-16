import { Module } from '@nestjs/common';
import { WebhooksService } from './webhooks.service';
import { TelegramWebhookService } from './telegram-webhook.service';
import { WebhooksController } from './webhooks.controller';
import { ChatModule } from '../chat/chat.module';

@Module({
  imports: [ChatModule],
  controllers: [WebhooksController],
  providers: [WebhooksService, TelegramWebhookService],
  exports: [WebhooksService, TelegramWebhookService],
})
export class WebhooksModule {}

