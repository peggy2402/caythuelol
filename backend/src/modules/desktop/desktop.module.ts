import { Module } from '@nestjs/common';

import { DesktopController } from './desktop.controller';
import { DesktopService } from './desktop.service';
import { SessionModule } from '../session/session.module';

@Module({
  imports: [SessionModule],
  controllers: [DesktopController],
  providers: [DesktopService],
  exports: [DesktopService],
})
export class DesktopModule {}
