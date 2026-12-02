import { Module } from '@nestjs/common';

import { SpectatorController } from './spectator.controller';
import { SpectatorService } from './spectator.service';

@Module({
  controllers: [SpectatorController],
  providers: [SpectatorService],
  exports: [SpectatorService],
})
export class SpectatorModule {}
