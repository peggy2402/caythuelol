import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { PricingModule } from '../pricing/pricing.module';
import { LoyaltyModule } from '../loyalty/loyalty.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ChatModule } from '../chat/chat.module';
import { MarketingModule } from '../marketing/marketing.module';
import { FinanceV2Module } from '../finance-v2/finance-v2.module';
import { OrderCheckoutService } from './services/order-checkout.service';
import { OrderLifecycleService } from './services/order-lifecycle.service';
import { OrderDisputeService } from './services/order-dispute.service';
import { OrderMatchesService } from './services/order-matches.service';
import { OrderSettlementService } from './services/order-settlement.service';
import { OrderMismatchService } from './services/order-mismatch.service';
import { AutoDispatchService } from './services/auto-dispatch.service';
import { AutoDispatchController } from './auto-dispatch.controller';

@Module({
  imports: [
    PricingModule,
    LoyaltyModule,
    NotificationsModule,
    ChatModule,
    MarketingModule,
    FinanceV2Module,
  ],
  controllers: [OrdersController, AutoDispatchController],
  providers: [
    OrderCheckoutService,
    OrderLifecycleService,
    OrderDisputeService,
    OrderMatchesService,
    OrderSettlementService,
    OrderMismatchService,
    AutoDispatchService,
    OrdersService,
  ],
  exports: [OrdersService, AutoDispatchService],
})
export class OrdersModule {}
