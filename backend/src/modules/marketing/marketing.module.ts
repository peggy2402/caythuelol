import { Module } from '@nestjs/common';
import { MarketingController } from './marketing.controller';
import { MarketingService } from './marketing.service';
import { MarketingBotService } from './marketing-bot.service';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [AiModule],
  controllers: [MarketingController],
  providers: [MarketingService, MarketingBotService],
  exports: [MarketingService, MarketingBotService],
})
export class MarketingModule {}
