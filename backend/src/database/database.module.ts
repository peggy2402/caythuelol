import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import User from './schemas/User';
import Order from './schemas/Order';
import Transaction from './schemas/Transaction';
import BoosterProfile from './schemas/BoosterProfile';
import BoosterService from './schemas/BoosterService';
import BoosterApplication from './schemas/BoosterApplication';
import Blog from './schemas/Blog';
import Comment from './schemas/Comment';
import Game from './schemas/Game';
import GameServiceTemplate from './schemas/GameServiceTemplate';
import Rank from './schemas/Rank';
import RankHistory from './schemas/RankHistory';
import Notification from './schemas/Notification';
import SystemSetting from './schemas/SystemSetting';
import VerificationCode from './schemas/VerificationCode';
import Withdrawal from './schemas/Withdrawal';
import Message from './schemas/Message';
import AuditLog from './schemas/AuditLog';
import Voucher from './schemas/Voucher';
import PointTransaction from './schemas/PointTransaction';
import RankingConfig from './schemas/RankingConfig';
import BoosterRankingHistory from './schemas/BoosterRankingHistory';
import WebhookLog from './schemas/WebhookLog';
import UnmatchedDeposit from './schemas/UnmatchedDeposit';
import DesktopDevice from './schemas/DesktopDevice';
import DesktopAuthSession from './schemas/DesktopAuthSession';
import SpectatorSession from './schemas/SpectatorSession';
import OperatingExpense from './schemas/OperatingExpense';
import SocialPost from './schemas/SocialPost';
import SocialAccount from './schemas/SocialAccount';
import AiModel from './schemas/AiModel';
import RefreshSession from './schemas/RefreshSession';
import OrderPayment from './schemas/OrderPayment';
import ContractorEarning from './schemas/ContractorEarning';
import PayoutRequest from './schemas/PayoutRequest';
import RefundTransaction from './schemas/RefundTransaction';
import FinancialLedger from './schemas/FinancialLedger';

const models = [
  { name: 'User', schema: User.schema },
  { name: 'Order', schema: Order.schema },
  { name: 'Transaction', schema: Transaction.schema },
  { name: 'BoosterProfile', schema: BoosterProfile.schema },
  { name: 'BoosterService', schema: BoosterService.schema },
  { name: 'BoosterApplication', schema: BoosterApplication.schema },
  { name: 'Blog', schema: Blog.schema },
  { name: 'Comment', schema: Comment.schema },
  { name: 'Game', schema: Game.schema },
  { name: 'GameServiceTemplate', schema: GameServiceTemplate.schema },
  { name: 'Rank', schema: Rank.schema },
  { name: 'RankHistory', schema: RankHistory.schema },
  { name: 'Notification', schema: Notification.schema },
  { name: 'SystemSetting', schema: SystemSetting.schema },
  { name: 'VerificationCode', schema: VerificationCode.schema },
  { name: 'Withdrawal', schema: Withdrawal.schema },
  { name: 'Message', schema: Message.schema },
  { name: 'AuditLog', schema: AuditLog.schema },
  { name: 'Voucher', schema: Voucher.schema },
  { name: 'PointTransaction', schema: PointTransaction.schema },
  { name: 'RankingConfig', schema: RankingConfig.schema },
  { name: 'BoosterRankingHistory', schema: BoosterRankingHistory.schema },
  { name: 'WebhookLog', schema: WebhookLog.schema },
  { name: 'UnmatchedDeposit', schema: UnmatchedDeposit.schema },
  { name: 'DesktopDevice', schema: DesktopDevice.schema },
  { name: 'DesktopAuthSession', schema: DesktopAuthSession.schema },
  { name: 'SpectatorSession', schema: SpectatorSession.schema },
  { name: 'OperatingExpense', schema: OperatingExpense.schema },
  { name: 'SocialPost', schema: SocialPost.schema },
  { name: 'SocialAccount', schema: SocialAccount.schema },
  { name: 'AiModel', schema: AiModel.schema },
  { name: 'RefreshSession', schema: RefreshSession.schema },
  { name: 'OrderPayment', schema: OrderPayment.schema },
  { name: 'ContractorEarning', schema: ContractorEarning.schema },
  { name: 'PayoutRequest', schema: PayoutRequest.schema },
  { name: 'RefundTransaction', schema: RefundTransaction.schema },
  { name: 'FinancialLedger', schema: FinancialLedger.schema },
];

@Global()
@Module({
  imports: [MongooseModule.forFeature(models)],
  exports: [MongooseModule.forFeature(models)],
})
export class DatabaseModule {}

