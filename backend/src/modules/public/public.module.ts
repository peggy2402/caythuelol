import { Module } from '@nestjs/common';
import { PublicService } from './public.service';
import { PublicController } from './public.controller';
import { PublicConfigService } from './services/public-config.service';
import { RiotLookupService } from './services/riot-lookup.service';
import { ValorantLookupService } from './services/valorant-lookup.service';

@Module({
  controllers: [PublicController],
  providers: [
    PublicConfigService,
    RiotLookupService,
    ValorantLookupService,
    PublicService,
  ],
  exports: [PublicService],
})
export class PublicModule {}
