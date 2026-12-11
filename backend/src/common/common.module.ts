import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MailService } from './mail.service';
import { DiscordService } from './discord.service';
import { DiscordVoiceTrackerService } from './discord-voice-tracker.service';
import { EventBudgetService } from './event-budget.service';
import { ExpoPushService } from './expo-push.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '30d' },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [MailService, DiscordService, DiscordVoiceTrackerService, EventBudgetService, ExpoPushService, JwtAuthGuard, RolesGuard],
  exports: [JwtModule, MailService, DiscordService, DiscordVoiceTrackerService, EventBudgetService, ExpoPushService, JwtAuthGuard, RolesGuard],
})
export class CommonModule {}

