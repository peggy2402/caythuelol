import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { DiscordAuthController } from './discord-auth.controller';
import { DesktopModule } from '../desktop/desktop.module';

@Module({
  imports: [DesktopModule],
  controllers: [AuthController, DiscordAuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}

