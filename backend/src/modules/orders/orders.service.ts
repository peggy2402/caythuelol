import { Injectable } from '@nestjs/common';
import { OrderStatus } from '../../database/schemas/Order';
import { OrderCheckoutService } from './services/order-checkout.service';
import { OrderLifecycleService } from './services/order-lifecycle.service';
import { OrderDisputeService } from './services/order-dispute.service';
import { OrderMatchesService } from './services/order-matches.service';
import { OrderSettlementService } from './services/order-settlement.service';
import { OrderMismatchService } from './services/order-mismatch.service';

/**
 * Thin Facade cho OrdersModule — ủy quyền sang 6 Domain Sub-Services chuyên trách.
 * Giữ nguyên 100% public API contract cho OrdersController và các module khác.
 */
@Injectable()
export class OrdersService {
  constructor(
    private readonly checkoutService: OrderCheckoutService,
    private readonly lifecycleService: OrderLifecycleService,
    private readonly disputeService: OrderDisputeService,
    private readonly matchesService: OrderMatchesService,
    private readonly settlementService: OrderSettlementService,
    private readonly mismatchService: OrderMismatchService,
  ) {}

  // --- Checkout & Account ---
  checkout(userId: string, body: any) {
    return this.checkoutService.checkout(userId, body);
  }

  listCustomerOrders(userId: string) {
    return this.checkoutService.listCustomerOrders(userId);
  }

  getOrderDetails(orderId: string, userId: string, userRole?: string) {
    return this.checkoutService.getOrderDetails(orderId, userId, userRole);
  }

  cancelOrder(
    orderId: string,
    userId: string,
    reason?: string,
    customerBankInfo?: { bankName?: string; accountNumber?: string; accountHolder?: string },
  ) {
    return this.checkoutService.cancelOrder(orderId, userId, reason, customerBankInfo);
  }

  updateOrderAccount(orderId: string, userId: string, accountData: any) {
    return this.checkoutService.updateOrderAccount(orderId, userId, accountData);
  }

  // --- Order Lifecycle ---
  confirmOrder(orderId: string, boosterId: string) {
    return this.lifecycleService.confirmOrder(orderId, boosterId);
  }

  respondOrder(
    orderId: string,
    boosterId: string,
    action: 'approve' | 'reject',
    reason?: string,
  ) {
    return this.lifecycleService.respondOrder(orderId, boosterId, action, reason);
  }

  getTransferCandidates(orderId: string, userId: string, userRole?: string) {
    return this.lifecycleService.getTransferCandidates(orderId, userId, userRole);
  }

  handoverOrder(
    orderId: string,
    boosterId: string,
    reason: string,
    currentProgress?: string,
    targetBoosterId?: string,
    userRole?: string,
  ) {
    return this.lifecycleService.handoverOrder(
      orderId,
      boosterId,
      reason,
      currentProgress,
      targetBoosterId,
      userRole,
    );
  }

  updateOrderStatus(
    orderId: string,
    boosterId: string,
    status: OrderStatus,
    userRole?: string,
  ) {
    return this.lifecycleService.updateOrderStatus(orderId, boosterId, status, userRole);
  }

  completeOrder(
    orderId: string,
    boosterId: string,
    resultData?: any,
    userRole?: string,
  ) {
    return this.lifecycleService.completeOrder(orderId, boosterId, resultData, userRole);
  }

  rateBooster(
    orderId: string,
    customerId: string,
    rating: { stars?: number; rating?: number; comment?: string },
  ) {
    return this.lifecycleService.rateBooster(orderId, customerId, rating);
  }

  // --- Disputes ---
  createDispute(
    orderId: string,
    userId: string,
    reason: string,
    userRole?: string,
    category?: string,
  ) {
    return this.disputeService.createDispute(orderId, userId, reason, userRole, category);
  }

  withdrawDispute(orderId: string, userId: string, userRole?: string) {
    return this.disputeService.withdrawDispute(orderId, userId, userRole);
  }

  // --- Matches & Progress ---
  updateOrderDetails(
    orderId: string,
    userId: string,
    updateData: any,
    userRole?: string,
  ) {
    return this.matchesService.updateOrderDetails(orderId, userId, updateData, userRole);
  }

  getOrderMatchDetail(orderId: string, matchId: string, userId: string, userRole?: string) {
    return this.matchesService.getOrderMatchDetail(orderId, matchId, userId, userRole);
  }

  addOrderMatch(orderId: string, userId: string, body: any, userRole?: string) {
    return this.matchesService.addOrderMatch(orderId, userId, body, userRole);
  }

  addOrderMatchesBatch(
    orderId: string,
    userId: string,
    matches: any[],
    userRole?: string,
  ) {
    return this.matchesService.addOrderMatchesBatch(orderId, userId, matches, userRole);
  }

  updateOrderMatch(orderId: string, userId: string, body: any, userRole?: string) {
    return this.matchesService.updateOrderMatch(orderId, userId, body, userRole);
  }

  deleteOrderMatch(
    orderId: string,
    userId: string,
    matchId: string,
    userRole?: string,
  ) {
    return this.matchesService.deleteOrderMatch(orderId, userId, matchId, userRole);
  }

  updateOrderSchedule(
    orderId: string,
    userId: string,
    schedule: any[],
    userRole?: string,
  ) {
    return this.matchesService.updateOrderSchedule(orderId, userId, schedule, userRole);
  }

  handleCoachingAction(
    orderId: string,
    userId: string,
    body: {
      action: 'confirm_schedule' | 'propose_reschedule' | 'accept_reschedule' | 'checkin';
      proposedStartAt?: string;
      reason?: string;
    },
    userRole?: string,
  ) {
    return this.matchesService.handleCoachingAction(orderId, userId, body, userRole);
  }

  // --- Settlement & Refunds ---
  payRemaining(orderId: string, customerId: string) {
    return this.settlementService.payRemaining(orderId, customerId);
  }

  updateQuoteDetails(orderId: string, customerId: string, body: any) {
    return this.lifecycleService.updateQuoteDetails(orderId, customerId, body);
  }

  rejectQuote(orderId: string, customerId: string) {
    return this.lifecycleService.rejectQuote(orderId, customerId);
  }

  settleOrder(orderId: string, userId: string, body?: any, userRole?: string) {
    return this.settlementService.settleOrder(orderId, userId, body, userRole);
  }

  refundOrder(orderId: string, userId: string, userRole?: string) {
    return this.settlementService.refundOrder(orderId, userId, userRole);
  }

  // --- Rank Mismatch & Requote ---
  verifyRankMismatch(
    orderId: string,
    boosterId: string,
    payload: {
      verifiedRank: string;
      proofImage: string;
      note?: string;
      proposedPrice?: number;
    },
  ) {
    return this.mismatchService.verifyRankMismatch(orderId, boosterId, payload);
  }

  confirmRequote(
    orderId: string,
    customerId: string,
    payload?: {
      account_info?: {
        username?: string;
        password?: string;
        platform?: string;
      };
      server?: string;
      note?: string;
    },
  ) {
    return this.mismatchService.confirmRequote(orderId, customerId, payload);
  }

  cancelMismatchOrder(orderId: string, userId: string, reason?: string) {
    return this.mismatchService.cancelMismatchOrder(orderId, userId, reason);
  }
}
