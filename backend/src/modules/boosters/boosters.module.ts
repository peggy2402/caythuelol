import { Module } from '@nestjs/common';
import { BoostersService } from './boosters.service';
import { BoostersController } from './boosters.controller';
import { NotificationsModule } from '../notifications/notifications.module';
import { ChatModule } from '../chat/chat.module';
import { AdminModule } from '../admin/admin.module';
import { BoosterMarketplaceService } from './services/booster-marketplace.service';
import { BoosterWorkspaceService } from './services/booster-workspace.service';
import { BoosterOnboardingService } from './services/booster-onboarding.service';

@Module({
  imports: [NotificationsModule, ChatModule, AdminModule],
  controllers: [BoostersController],
  providers: [
    BoosterMarketplaceService,
    BoosterWorkspaceService,
    BoosterOnboardingService,
    BoostersService,
  ],
  exports: [BoostersService],
})
export class BoostersModule {}
