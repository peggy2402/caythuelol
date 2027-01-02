import { Injectable } from '@nestjs/common';
import { BoosterMarketplaceService } from './services/booster-marketplace.service';
import { BoosterWorkspaceService } from './services/booster-workspace.service';
import { BoosterOnboardingService } from './services/booster-onboarding.service';

export { DEFAULT_SERVICE_SETTINGS } from './services/booster-constants';

/**
 * Thin Facade cho BoostersModule — ủy quyền sang 3 Domain Sub-Services chuyên trách.
 */
@Injectable()
export class BoostersService {
  constructor(
    private readonly marketplaceService: BoosterMarketplaceService,
    private readonly workspaceService: BoosterWorkspaceService,
    private readonly onboardingService: BoosterOnboardingService,
  ) {}

  getAvailableServiceTypes(...args: Parameters<BoosterMarketplaceService['getAvailableServiceTypes']>) {
    return this.marketplaceService.getAvailableServiceTypes(...args);
  }

  listMarketplaceServices(...args: Parameters<BoosterMarketplaceService['listMarketplaceServices']>) {
    return this.marketplaceService.listMarketplaceServices(...args);
  }

  getServiceDetail(...args: Parameters<BoosterMarketplaceService['getServiceDetail']>) {
    return this.marketplaceService.getServiceDetail(...args);
  }

  listBoosters(...args: Parameters<BoosterMarketplaceService['listBoosters']>) {
    return this.marketplaceService.listBoosters(...args);
  }

  getBoosterById(...args: Parameters<BoosterMarketplaceService['getBoosterById']>) {
    return this.marketplaceService.getBoosterById(...args);
  }

  pingBooster(...args: Parameters<BoosterMarketplaceService['pingBooster']>) {
    return this.marketplaceService.pingBooster(...args);
  }

  toggleAvailability(...args: Parameters<BoosterWorkspaceService['toggleAvailability']>) {
    return this.workspaceService.toggleAvailability(...args);
  }

  getJobMarket(...args: Parameters<BoosterWorkspaceService['getJobMarket']>) {
    return this.workspaceService.getJobMarket(...args);
  }

  claimJob(...args: Parameters<BoosterWorkspaceService['claimJob']>) {
    return this.workspaceService.claimJob(...args);
  }

  requestQuoteRevision(...args: Parameters<BoosterWorkspaceService['requestQuoteRevision']>) {
    return this.workspaceService.requestQuoteRevision(...args);
  }

  withdrawQuote(...args: Parameters<BoosterWorkspaceService['withdrawQuote']>) {
    return this.workspaceService.withdrawQuote(...args);
  }

  getMyOrders(...args: Parameters<BoosterWorkspaceService['getMyOrders']>) {
    return this.workspaceService.getMyOrders(...args);
  }

  getServiceSettings(...args: Parameters<BoosterWorkspaceService['getServiceSettings']>) {
    return this.workspaceService.getServiceSettings(...args);
  }

  updateCosmetics(...args: Parameters<BoosterWorkspaceService['updateCosmetics']>) {
    return this.workspaceService.updateCosmetics(...args);
  }

  saveServiceSettings(...args: Parameters<BoosterWorkspaceService['saveServiceSettings']>) {
    return this.workspaceService.saveServiceSettings(...args);
  }

  generateCouponCode(...args: Parameters<BoosterWorkspaceService['generateCouponCode']>) {
    return this.workspaceService.generateCouponCode(...args);
  }

  getStats(...args: Parameters<BoosterWorkspaceService['getStats']>) {
    return this.workspaceService.getStats(...args);
  }

  becomeBooster(...args: Parameters<BoosterOnboardingService['becomeBooster']>) {
    return this.onboardingService.becomeBooster(...args);
  }

  getMyApplication(...args: Parameters<BoosterOnboardingService['getMyApplication']>) {
    return this.onboardingService.getMyApplication(...args);
  }

  getPaymentStatus(...args: Parameters<BoosterOnboardingService['getPaymentStatus']>) {
    return this.onboardingService.getPaymentStatus(...args);
  }

  apply(...args: Parameters<BoosterOnboardingService['apply']>) {
    return this.onboardingService.apply(...args);
  }

  resign(...args: Parameters<BoosterOnboardingService['resign']>) {
    return this.onboardingService.resign(...args);
  }
}
