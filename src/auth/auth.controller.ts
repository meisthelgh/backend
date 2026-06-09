import { Body, Controller, Logger, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { AdminLoginDto } from './dto/admin-login.dto';
import { WechatLoginDto } from './dto/wechat-login.dto';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private readonly authService: AuthService) {}

  @Post('admin/login')
  adminLogin(@Body() dto: AdminLoginDto, @Req() req: Request) {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    this.logger.log(
      `[admin/login] 收到请求 ip=${ip} phone=${this.maskPhone(dto.phone)}`,
    );
    return this.authService.adminLogin(dto);
  }

  @Post('wechat/login')
  wechatLogin(@Body() dto: WechatLoginDto, @Req() req: Request) {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    this.logger.log(
      `[wechat/login] 收到请求 ip=${ip} codeLen=${dto.code?.length ?? 0} phoneCodeLen=${dto.phoneCode?.length ?? 0} nickname=${dto.nickname ?? '(空)'}`,
    );
    return this.authService.wechatLogin(dto);
  }

  private maskPhone(phone?: string): string {
    if (!phone || phone.length < 7) return '***';
    return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
  }
}
