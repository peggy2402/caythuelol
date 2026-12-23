import { Module } from '@nestjs/common';
import { PublicService } from './public.service';
import { PublicController } from './public.controller';
import { PublicConfigService } from './services/public-config.service';
import { RiotLookupService } from './services/riot-lookup.service';
import { ValorantLookupService } from './services/valorant-lookup.service';
import { TftCompsService } from './services/tft-comps.service';

@Module({
  controllers: [PublicController],
  providers: [
    PublicConfigService,
    RiotLookupService,
    ValorantLookupService,
    TftCompsService,
    PublicService,
  ],
  exports: [PublicService],
})
export class PublicModule {}
