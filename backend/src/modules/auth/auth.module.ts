import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { DiscordAuthController } from './discord-auth.controller';
import { DesktopModule } from '../desktop/desktop.module';
import { SessionModule } from '../session/session.module';
import { MarketingModule } from '../marketing/marketing.module';

@Module({
  imports: [DesktopModule, SessionModule, MarketingModule],
  controllers: [AuthController, DiscordAuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}

