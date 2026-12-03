import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { ReqUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { DesktopService } from './desktop.service';
import {
  ExchangeDesktopGoogleAuthDto,
  RegisterDesktopDeviceDto,
  StartDesktopGoogleAuthDto,
} from './dto/desktop.dto';

@ApiTags('Desktop')
@Controller('desktop')
export class DesktopController {
  constructor(private readonly desktopService: DesktopService) {}

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('devices/register')
  @ApiOperation({ summary: 'Đăng ký hoặc cập nhật thiết bị LeoRank Desktop' })
  async registerDevice(@ReqUser() user: any, @Body() dto: RegisterDesktopDeviceDto) {
    return this.desktopService.registerDevice(user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('devices')
  @ApiOperation({ summary: 'Danh sách thiết bị LeoRank Desktop đã liên kết' })
  async listDevices(@ReqUser() user: any) {
    return this.desktopService.listDevices(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Delete('devices/:deviceId')
  @ApiOperation({ summary: 'Thu hồi quyền truy cập của một thiết bị LeoRank Desktop' })
  async revokeDevice(@ReqUser() user: any, @Param('deviceId') deviceId: string) {
    return this.desktopService.revokeDevice(user.userId, deviceId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('orders')
  @ApiOperation({ summary: 'Danh sách đơn hàng an toàn (không chứa mật khẩu game) cho Desktop' })
  async listDesktopOrders(@ReqUser() user: any) {
    return this.desktopService.listDesktopOrders(user.userId, user.role);
  }

  @Public()
  @Post('auth/google/start')
  @ApiOperation({ summary: 'Khởi tạo phiên đăng nhập Google PKCE cho LeoRank Desktop' })
  async startGoogleAuth(@Body() dto: StartDesktopGoogleAuthDto) {
    return this.desktopService.startGoogleAuthSession(dto);
  }

  @Public()
  @Post('auth/google/exchange')
  @ApiOperation({ summary: 'Kiểm tra / đổi mã PKCE đăng nhập Google cho LeoRank Desktop' })
  async exchangeGoogleAuth(@Body() dto: ExchangeDesktopGoogleAuthDto) {
    return this.desktopService.exchangeGoogleAuthSession(dto);
  }

  @Public()
  @Get('app/version')
  @ApiOperation({ summary: 'Thông tin phiên bản & danh sách bản phát hành LeoRank Desktop' })
  async getAppVersion() {
    return this.desktopService.getLatestReleaseInfo();
  }
}
