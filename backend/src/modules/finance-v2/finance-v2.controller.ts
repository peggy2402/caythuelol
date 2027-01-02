import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ReqUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../database/schemas/User';
import { FinanceV2Service } from './finance-v2.service';

@ApiTags('Finance V2 (Model B)')
@Controller('finance-v2')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class FinanceV2Controller {
  constructor(private readonly financeV2Service: FinanceV2Service) {}

  @Get('status')
  @ApiOperation({ summary: 'Kiểm tra trạng thái chuyển đổi tài chính Model B' })
  async getStatus() {
    return this.financeV2Service.getStatus();
  }

  @Post('orders/:orderId/payment-intent')
  @ApiOperation({ summary: 'Tạo mã thanh toán gắn với đơn hàng cụ thể (Order-Based Checkout)' })
  async createOrderPaymentIntent(
    @Param('orderId') orderId: string,
    @ReqUser() user: any,
  ) {
    return this.financeV2Service.createOrderPaymentIntent(orderId, user.userId);
  }

  @Post('orders/:orderId/simulate-test-payment')
  @ApiOperation({ summary: 'Giả lập thanh toán thành công dành riêng cho tài khoản Test' })
  async simulateTestPayment(
    @Param('orderId') orderId: string,
    @ReqUser() user: any,
  ) {
    return this.financeV2Service.simulateTestOrderPayment(orderId, user.userId);
  }

  @Post('orders/:orderId/refund-request')
  @ApiOperation({ summary: 'Gửi yêu cầu hoàn tiền về tài khoản ngân hàng gốc' })
  async createRefundRequest(
    @Param('orderId') orderId: string,
    @ReqUser() user: any,
    @Body()
    body: {
      refundAmount: number;
      reason: string;
      customerBankInfo: {
        bankName: string;
        accountNumber: string;
        accountHolder: string;
      };
    },
  ) {
    return this.financeV2Service.createRefundRequest({
      orderId,
      customerId: user.userId,
      refundAmount: body.refundAmount,
      reason: body.reason,
      customerBankInfo: body.customerBankInfo,
    });
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.BOOSTER)
  @Get('contractor/earnings')
  @ApiOperation({ summary: 'Xem sổ cái thù lao CTV (PENDING / HELD / AVAILABLE / PAID)' })
  async getContractorEarnings(@ReqUser() user: any) {
    return this.financeV2Service.getContractorEarnings(user.userId);
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.BOOSTER)
  @Post('contractor/payouts')
  @ApiOperation({ summary: 'Tạo yêu cầu chi trả thù lao CTV (tự động tính khấu trừ TNCN 10%)' })
  async createContractorPayout(
    @ReqUser() user: any,
    @Body() body: { earningIds: string[]; bankInfo?: any },
  ) {
    return this.financeV2Service.createContractorPayoutRequest(
      user.userId,
      body.earningIds,
      body.bankInfo,
    );
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Get('admin/summary')
  @ApiOperation({ summary: 'Báo cáo tổng hợp đối soát tài chính Model B cho Admin' })
  async getAdminSummary(@Query('scope') scope?: string) {
    const norm = scope === 'test' || scope === 'all' ? scope : 'prod';
    return this.financeV2Service.getAdminFinanceSummary(norm);
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Get('admin/queue')
  @ApiOperation({ summary: 'Danh sách yêu cầu chi trả CTV & hoàn tiền chờ xử lý' })
  async getAdminQueue(@Query('scope') scope?: string) {
    const norm = scope === 'test' || scope === 'all' ? scope : 'prod';
    return this.financeV2Service.getAdminPayoutsAndRefunds(norm);
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Post('admin/payouts/:payoutId/process')
  @ApiOperation({ summary: 'Duyệt chi trả hoặc từ chối yêu cầu thù lao CTV kèm mã chuyển khoản' })
  async processAdminPayout(
    @Param('payoutId') payoutId: string,
    @ReqUser() user: any,
    @Body()
    body: {
      action: 'APPROVE_PAID' | 'REJECT';
      bankTransferRef?: string;
      note?: string;
      rejectReasonCode?: string;
    },
  ) {
    return this.financeV2Service.processAdminPayout({
      payoutId,
      adminId: user.userId,
      action: body.action,
      bankTransferRef: body.bankTransferRef,
      note: body.note,
      rejectReasonCode: body.rejectReasonCode,
    });
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Post('admin/refunds/:refundId/process')
  @ApiOperation({ summary: 'Xác nhận hoàn tiền về TK gốc của khách hàng hoặc từ chối yêu cầu hoàn tiền' })
  async processAdminRefund(
    @Param('refundId') refundId: string,
    @ReqUser() user: any,
    @Body() body: { action: 'COMPLETE' | 'REJECT'; bankTransferRef?: string },
  ) {
    return this.financeV2Service.processAdminRefund({
      refundId,
      adminId: user.userId,
      action: body.action,
      bankTransferRef: body.bankTransferRef,
    });
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @Post('admin/refunds/:refundId/remind-bank')
  @ApiOperation({ summary: 'Gửi email & thông báo nhắc khách hàng cập nhật STK ngân hàng nhận hoàn tiền' })
  async remindCustomerRefundBankInfo(@Param('refundId') refundId: string) {
    return this.financeV2Service.remindCustomerRefundBankInfo(refundId);
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  @Post('admin/toggle')
  @ApiOperation({ summary: 'Bật/tắt chế độ tài chính Zero-Wallet (Model B) qua SystemSetting' })
  async toggleV2(
    @ReqUser() user: any,
    @Body() body: { enabled: boolean },
  ) {
    return this.financeV2Service.setV2Enabled(Boolean(body.enabled), user.userId);
  }
}
