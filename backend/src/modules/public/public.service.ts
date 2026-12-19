import { Injectable } from '@nestjs/common';
import { GamePlayerLookupDto, GameMatchLookupDto } from './dto/riot.dto';
import { PublicConfigService } from './services/public-config.service';
import { RiotLookupService } from './services/riot-lookup.service';
import { ValorantLookupService } from './services/valorant-lookup.service';

/**
 * Thin Facade cho PublicModule — ủy quyền sang 3 Domain Sub-Services chuyên trách.
 */
@Injectable()
export class PublicService {
  constructor(
    private readonly configService: PublicConfigService,
    private readonly riotService: RiotLookupService,
    private readonly valorantService: ValorantLookupService,
  ) {}

  getPublicSettings(...args: Parameters<PublicConfigService['getPublicSettings']>) {
    return this.configService.getPublicSettings(...args);
  }

  getServiceTemplates(...args: Parameters<PublicConfigService['getServiceTemplates']>) {
    return this.configService.getServiceTemplates(...args);
  }

  getServiceTemplateDetail(...args: Parameters<PublicConfigService['getServiceTemplateDetail']>) {
    return this.configService.getServiceTemplateDetail(...args);
  }

  validateCoupon(...args: Parameters<PublicConfigService['validateCoupon']>) {
    return this.configService.validateCoupon(...args);
  }

  uploadFileBuffer(...args: Parameters<PublicConfigService['uploadFileBuffer']>) {
    return this.configService.uploadFileBuffer(...args);
  }

  getAovHeroes(...args: Parameters<PublicConfigService['getAovHeroes']>) {
    return this.configService.getAovHeroes(...args);
  }

  getWithdrawFee(...args: Parameters<PublicConfigService['getWithdrawFee']>) {
    return this.configService.getWithdrawFee(...args);
  }

  getGamesOverview(...args: Parameters<PublicConfigService['getGamesOverview']>) {
    return this.configService.getGamesOverview(...args);
  }

  updateWithdrawFee(...args: Parameters<PublicConfigService['updateWithdrawFee']>) {
    return this.configService.updateWithdrawFee(...args);
  }

  getPlatformFee(...args: Parameters<PublicConfigService['getPlatformFee']>) {
    return this.configService.getPlatformFee(...args);
  }

  getSystemConfig(...args: Parameters<PublicConfigService['getSystemConfig']>) {
    return this.configService.getSystemConfig(...args);
  }

  getPublicEvents(...args: Parameters<PublicConfigService['getPublicEvents']>) {
    return this.configService.getPublicEvents(...args);
  }

  getPublicEventById(...args: Parameters<PublicConfigService['getPublicEventById']>) {
    return this.configService.getPublicEventById(...args);
  }

  submitContact(...args: Parameters<PublicConfigService['submitContact']>) {
    return this.configService.submitContact(...args);
  }

  submitFeedback(...args: Parameters<PublicConfigService['submitFeedback']>) {
    return this.configService.submitFeedback(...args);
  }

  getRankStats(...args: Parameters<PublicConfigService['getRankStats']>) {
    return this.configService.getRankStats(...args);
  }

  detectGeoLocale(...args: Parameters<PublicConfigService['detectGeoLocale']>) {
    return this.configService.detectGeoLocale(...args);
  }

  getLatestDDragonVersion(...args: Parameters<RiotLookupService['getLatestDDragonVersion']>) {
    return this.riotService.getLatestDDragonVersion(...args);
  }

  getDDragonVersions(...args: Parameters<RiotLookupService['getDDragonVersions']>) {
    return this.riotService.getDDragonVersions(...args);
  }

  getChampions(...args: Parameters<RiotLookupService['getChampions']>) {
    return this.riotService.getChampions(...args);
  }

  getRiotPlayer(...args: Parameters<RiotLookupService['getRiotPlayer']>) {
    return this.riotService.getRiotPlayer(...args);
  }

  getRiotMatch(...args: Parameters<RiotLookupService['getRiotMatch']>) {
    return this.riotService.getRiotMatch(...args);
  }

  getValorantAgents(...args: Parameters<ValorantLookupService['getValorantAgents']>) {
    return this.valorantService.getValorantAgents(...args);
  }

  getValorantLeaderboardTopRR(...args: Parameters<ValorantLookupService['getValorantLeaderboardTopRR']>) {
    return this.valorantService.getValorantLeaderboardTopRR(...args);
  }

  lookupValorantPlayer(...args: Parameters<ValorantLookupService['lookupValorantPlayer']>) {
    return this.valorantService.lookupValorantPlayer(...args);
  }

  lookupValorantMatch(...args: Parameters<ValorantLookupService['lookupValorantMatch']>) {
    return this.valorantService.lookupValorantMatch(...args);
  }

  // Tra cứu Đa Năng (Unified Game Lookup) cho mọi game
  async lookupUnifiedPlayer(input: GamePlayerLookupDto) {
    const game = (input.game || 'LOL').toUpperCase();
    if (game.includes('VAL')) {
      return this.valorantService.lookupValorantPlayer(input);
    }
    return this.riotService.getRiotPlayer(input);
  }

  async lookupUnifiedMatch(input: GameMatchLookupDto) {
    const game = (input.game || 'LOL').toUpperCase();
    if (game.includes('VAL')) {
      return this.valorantService.lookupValorantMatch(input);
    }
    return this.riotService.getRiotMatch(input);
  }
}
