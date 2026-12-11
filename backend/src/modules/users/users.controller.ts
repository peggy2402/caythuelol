import { Controller, Get, Post, Patch, Put, Delete, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ReqUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('Users')
@Controller('user')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('profile')
  @ApiOperation({ summary: 'Get current user profile' })
  async getProfile(@ReqUser() user: any) {
    return this.usersService.getProfile(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('profile')
  @ApiOperation({ summary: 'Update profile info (POST)' })
  async updateProfilePost(
    @ReqUser() user: any,
    @Body() body: { username?: string; avatar?: string; bio?: string; booster_info?: { bio?: string } },
  ) {
    return this.usersService.updateProfile(user.userId, body);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Put('profile')
  @ApiOperation({ summary: 'Update profile info (PUT)' })
  async updateProfilePut(
    @ReqUser() user: any,
    @Body() body: { username?: string; avatar?: string; bio?: string; booster_info?: { bio?: string } },
  ) {
    return this.usersService.updateProfile(user.userId, body);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Patch('profile')
  @ApiOperation({ summary: 'Update profile info (PATCH)' })
  async updateProfile(
    @ReqUser() user: any,
    @Body() body: { username?: string; avatar?: string; bio?: string; booster_info?: { bio?: string } },
  ) {
    return this.usersService.updateProfile(user.userId, body);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Put('booster-profile')
  @ApiOperation({ summary: 'Update booster game ranks and profile' })
  async updateBoosterProfile(
    @ReqUser() user: any,
    @Body() body: { bio?: string; displayName?: string; games?: any[]; currentRank?: string; highestRank?: string },
  ) {
    return this.usersService.updateBoosterProfile(user.userId, body);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('bank-info')
  @ApiOperation({ summary: 'Update bank info' })
  async updateBankInfo(
    @ReqUser() user: any,
    @Body() body: { bankName: string; accountNumber: string; accountHolder: string },
  ) {
    return this.usersService.updateBankInfo(user.userId, body);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('bookmarks')
  @ApiOperation({ summary: 'Toggle booster bookmark' })
  async toggleBookmark(@ReqUser() user: any, @Body('boosterId') boosterId: string) {
    return this.usersService.toggleBookmark(user.userId, boosterId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('bookmarks')
  @ApiOperation({ summary: 'Get bookmarked boosters' })
  async getBookmarks(@ReqUser() user: any) {
    return this.usersService.getBookmarks(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Get('events/joined')
  @ApiOperation({ summary: 'Get list of event IDs joined by current user' })
  async getJoinedEvents(@ReqUser() user: any) {
    return this.usersService.getJoinedEvents(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Post('events/join')
  @ApiOperation({ summary: 'Mark an event as joined in user listEventJoined' })
  async joinEvent(@ReqUser() user: any, @Body('eventId') eventId: string) {
    return this.usersService.joinEvent(user.userId, eventId);
  }

  @Public()
  @Post('feedback')
  @ApiOperation({ summary: 'Send user feedback' })
  async sendFeedback(
    @ReqUser() user: any,
    @Body() body: { type: string; content: string; imageUrl?: string },
  ) {
    return this.usersService.sendFeedback(user?.userId || null, body);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Delete('delete')
  @ApiOperation({ summary: 'Delete current user account permanently (/api/user/delete)' })
  async deleteAccount(@ReqUser() user: any) {
    return this.usersService.deleteAccount(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Delete()
  @ApiOperation({ summary: 'Delete current user account permanently (/api/user)' })
  async deleteAccountRestful(@ReqUser() user: any) {
    return this.usersService.deleteAccount(user.userId);
  }
}

