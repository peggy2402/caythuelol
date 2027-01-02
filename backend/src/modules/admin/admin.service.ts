import { Injectable } from '@nestjs/common';
import { AdminAnalyticsService } from './services/admin-analytics.service';
import { AdminFinanceService } from './services/admin-finance.service';
import { AdminUsersService } from './services/admin-users.service';
import { AdminDisputesService } from './services/admin-disputes.service';
import { AdminCmsService } from './services/admin-cms.service';

/**
 * Thin Facade cho AdminModule — ủy quyền sang 5 Domain Sub-Services chuyên trách.
 * Bảo toàn 100% chữ ký TypeScript (qua Parameters<...>) cho AdminController và các caller khác.
 */
@Injectable()
export class AdminService {
  constructor(
    private readonly analyticsService: AdminAnalyticsService,
    private readonly financeService: AdminFinanceService,
    private readonly usersService: AdminUsersService,
    private readonly disputesService: AdminDisputesService,
    private readonly cmsService: AdminCmsService,
  ) {}

  getStats(...args: Parameters<AdminAnalyticsService['getStats']>) {
    return this.analyticsService.getStats(...args);
  }

  getTop100Rankings(...args: Parameters<AdminAnalyticsService['getTop100Rankings']>) {
    return this.analyticsService.getTop100Rankings(...args);
  }

  getGameMetrics(...args: Parameters<AdminAnalyticsService['getGameMetrics']>) {
    return this.analyticsService.getGameMetrics(...args);
  }

  getTrafficSummary(...args: Parameters<AdminAnalyticsService['getTrafficSummary']>) {
    return this.analyticsService.getTrafficSummary(...args);
  }

  createTrafficProject(...args: Parameters<AdminAnalyticsService['createTrafficProject']>) {
    return this.analyticsService.createTrafficProject(...args);
  }

  addTrafficKeywords(...args: Parameters<AdminAnalyticsService['addTrafficKeywords']>) {
    return this.analyticsService.addTrafficKeywords(...args);
  }

  listOperatingExpenses(...args: Parameters<AdminFinanceService['listOperatingExpenses']>) {
    return this.financeService.listOperatingExpenses(...args);
  }

  createOperatingExpense(...args: Parameters<AdminFinanceService['createOperatingExpense']>) {
    return this.financeService.createOperatingExpense(...args);
  }

  deleteOperatingExpense(...args: Parameters<AdminFinanceService['deleteOperatingExpense']>) {
    return this.financeService.deleteOperatingExpense(...args);
  }

  updateTaxConfig(...args: Parameters<AdminFinanceService['updateTaxConfig']>) {
    return this.financeService.updateTaxConfig(...args);
  }

  previewFinancialReset(...args: Parameters<AdminFinanceService['previewFinancialReset']>) {
    return this.financeService.previewFinancialReset(...args);
  }

  executeFinancialReset(...args: Parameters<AdminFinanceService['executeFinancialReset']>) {
    return this.financeService.executeFinancialReset(...args);
  }

  adjustBalance(...args: Parameters<AdminFinanceService['adjustBalance']>) {
    return this.financeService.adjustBalance(...args);
  }

  getWithdrawals(...args: Parameters<AdminFinanceService['getWithdrawals']>) {
    return this.financeService.getWithdrawals(...args);
  }

  handleWithdrawalAction(...args: Parameters<AdminFinanceService['handleWithdrawalAction']>) {
    return this.financeService.handleWithdrawalAction(...args);
  }

  getDeposits(...args: Parameters<AdminFinanceService['getDeposits']>) {
    return this.financeService.getDeposits(...args);
  }

  getTransactions(...args: Parameters<AdminFinanceService['getTransactions']>) {
    return this.financeService.getTransactions(...args);
  }

  getTransactionById(...args: Parameters<AdminFinanceService['getTransactionById']>) {
    return this.financeService.getTransactionById(...args);
  }

  rejectTransaction(...args: Parameters<AdminFinanceService['rejectTransaction']>) {
    return this.financeService.rejectTransaction(...args);
  }

  listUsers(...args: Parameters<AdminUsersService['listUsers']>) {
    return this.usersService.listUsers(...args);
  }

  getBoosters(...args: Parameters<AdminUsersService['getBoosters']>) {
    return this.usersService.getBoosters(...args);
  }

  createBooster(...args: Parameters<AdminUsersService['createBooster']>) {
    return this.usersService.createBooster(...args);
  }

  editBoosterProfile(...args: Parameters<AdminUsersService['editBoosterProfile']>) {
    return this.usersService.editBoosterProfile(...args);
  }

  listStaffs(...args: Parameters<AdminUsersService['listStaffs']>) {
    return this.usersService.listStaffs(...args);
  }

  assignStaff(...args: Parameters<AdminUsersService['assignStaff']>) {
    return this.usersService.assignStaff(...args);
  }

  updateStaffPermissions(...args: Parameters<AdminUsersService['updateStaffPermissions']>) {
    return this.usersService.updateStaffPermissions(...args);
  }

  removeStaff(...args: Parameters<AdminUsersService['removeStaff']>) {
    return this.usersService.removeStaff(...args);
  }

  demoteBooster(...args: Parameters<AdminUsersService['demoteBooster']>) {
    return this.usersService.demoteBooster(...args);
  }

  toggleBanUser(...args: Parameters<AdminUsersService['toggleBanUser']>) {
    return this.usersService.toggleBanUser(...args);
  }

  toggleTestAccount(...args: Parameters<AdminUsersService['toggleTestAccount']>) {
    return this.usersService.toggleTestAccount(...args);
  }

  listBoosterApplications(...args: Parameters<AdminUsersService['listBoosterApplications']>) {
    return this.usersService.listBoosterApplications(...args);
  }

  approveBooster(...args: Parameters<AdminUsersService['approveBooster']>) {
    return this.usersService.approveBooster(...args);
  }

  rejectBooster(...args: Parameters<AdminUsersService['rejectBooster']>) {
    return this.usersService.rejectBooster(...args);
  }

  getUserById(...args: Parameters<AdminUsersService['getUserById']>) {
    return this.usersService.getUserById(...args);
  }

  getUserStats(...args: Parameters<AdminUsersService['getUserStats']>) {
    return this.usersService.getUserStats(...args);
  }

  listDisputes(...args: Parameters<AdminDisputesService['listDisputes']>) {
    return this.disputesService.listDisputes(...args);
  }

  resolveDispute(...args: Parameters<AdminDisputesService['resolveDispute']>) {
    return this.disputesService.resolveDispute(...args);
  }

  getOrders(...args: Parameters<AdminDisputesService['getOrders']>) {
    return this.disputesService.getOrders(...args);
  }

  getDisputes(...args: Parameters<AdminDisputesService['getDisputes']>) {
    return this.disputesService.getDisputes(...args);
  }

  updateDisputeNote(...args: Parameters<AdminDisputesService['updateDisputeNote']>) {
    return this.disputesService.updateDisputeNote(...args);
  }

  getSettings(...args: Parameters<AdminCmsService['getSettings']>) {
    return this.cmsService.getSettings(...args);
  }

  updateSetting(...args: Parameters<AdminCmsService['updateSetting']>) {
    return this.cmsService.updateSetting(...args);
  }

  getBlogs(...args: Parameters<AdminCmsService['getBlogs']>) {
    return this.cmsService.getBlogs(...args);
  }

  createBlog(...args: Parameters<AdminCmsService['createBlog']>) {
    return this.cmsService.createBlog(...args);
  }

  updateBlog(...args: Parameters<AdminCmsService['updateBlog']>) {
    return this.cmsService.updateBlog(...args);
  }

  deleteBlog(...args: Parameters<AdminCmsService['deleteBlog']>) {
    return this.cmsService.deleteBlog(...args);
  }

  bulkUpdateBlogs(...args: Parameters<AdminCmsService['bulkUpdateBlogs']>) {
    return this.cmsService.bulkUpdateBlogs(...args);
  }

  archiveOldAiBlogs(...args: Parameters<AdminCmsService['archiveOldAiBlogs']>) {
    return this.cmsService.archiveOldAiBlogs(...args);
  }

  createAuditLog(...args: Parameters<AdminCmsService['createAuditLog']>) {
    return this.cmsService.createAuditLog(...args);
  }

  getAuditLogs(...args: Parameters<AdminCmsService['getAuditLogs']>) {
    return this.cmsService.getAuditLogs(...args);
  }

  getRiotKey(...args: Parameters<AdminCmsService['getRiotKey']>) {
    return this.cmsService.getRiotKey(...args);
  }

  saveRiotKey(...args: Parameters<AdminCmsService['saveRiotKey']>) {
    return this.cmsService.saveRiotKey(...args);
  }

  getValorantKey(...args: Parameters<AdminCmsService['getValorantKey']>) {
    return this.cmsService.getValorantKey(...args);
  }

  saveValorantKey(...args: Parameters<AdminCmsService['saveValorantKey']>) {
    return this.cmsService.saveValorantKey(...args);
  }

  getDiscordConfig(...args: Parameters<AdminCmsService['getDiscordConfig']>) {
    return this.cmsService.getDiscordConfig(...args);
  }

  saveDiscordConfig(...args: Parameters<AdminCmsService['saveDiscordConfig']>) {
    return this.cmsService.saveDiscordConfig(...args);
  }

  testDiscordBotConnection(...args: Parameters<AdminCmsService['testDiscordBotConnection']>) {
    return this.cmsService.testDiscordBotConnection(...args);
  }

  getWithdrawFee(...args: Parameters<AdminCmsService['getWithdrawFee']>) {
    return this.cmsService.getWithdrawFee(...args);
  }

  updateWithdrawFee(...args: Parameters<AdminCmsService['updateWithdrawFee']>) {
    return this.cmsService.updateWithdrawFee(...args);
  }

  getPlatformFee(...args: Parameters<AdminCmsService['getPlatformFee']>) {
    return this.cmsService.getPlatformFee(...args);
  }

  getAdminEvents(...args: Parameters<AdminCmsService['getAdminEvents']>) {
    return this.cmsService.getAdminEvents(...args);
  }

  saveAdminEvents(...args: Parameters<AdminCmsService['saveAdminEvents']>) {
    return this.cmsService.saveAdminEvents(...args);
  }

  toggleAdminEventStatus(...args: Parameters<AdminCmsService['toggleAdminEventStatus']>) {
    return this.cmsService.toggleAdminEventStatus(...args);
  }

  broadcastEventEmail(...args: Parameters<AdminCmsService['broadcastEventEmail']>) {
    return this.cmsService.broadcastEventEmail(...args);
  }
}
