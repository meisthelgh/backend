import { BadRequestException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { WechatService } from '../wechat/wechat.service';
import { AdminLoginDto } from './dto/admin-login.dto';
import { WechatLoginDto } from './dto/wechat-login.dto';

const DEFAULT_NICKNAME = '雅悦用户';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly wechat: WechatService,
    private readonly jwt: JwtService,
  ) {}

  async adminLogin(dto: AdminLoginDto) {
    const phone = dto.phone?.trim();
    const password = dto.password;

    if (!phone) {
      throw new BadRequestException('请输入手机号码');
    }
    if (!/^1\d{10}$/.test(phone)) {
      throw new BadRequestException('手机号码格式不正确');
    }
    if (!password) {
      throw new BadRequestException('请输入密码');
    }

    const admin = await this.prisma.admin.findUnique({
      where: { phone },
    });

    if (!admin) {
      throw new UnauthorizedException('手机号或密码错误');
    }

    const matched = await bcrypt.compare(password, admin.passwordHash);
    if (!matched) {
      throw new UnauthorizedException('手机号或密码错误');
    }

    const token = await this.jwt.signAsync({
      sub: admin.id,
      phone: admin.phone,
      role: 'admin',
    });

    this.logger.log(`[admin/login] 登录成功 id=${admin.id}`);

    return {
      token,
      adminInfo: {
        id: admin.id,
        phone: admin.phone,
        name: admin.name ?? undefined,
      },
    };
  }

  async wechatLogin(dto: WechatLoginDto) {
    this.logger.log('[1/5] 开始处理 wechatLogin');
    const code = dto.code?.trim();
    const phoneCode = dto.phoneCode?.trim();

    if (!code) {
      this.logger.warn('[1/5] 失败: 缺少 code');
      throw new BadRequestException('缺少微信登录 code');
    }
    if (!phoneCode) {
      this.logger.warn('[1/5] 失败: 缺少 phoneCode');
      throw new BadRequestException('缺少手机号授权 code');
    }

    this.logger.log('[2/5] 调用微信接口换取 openid / 手机号');
    const [{ openid }, phone] = await Promise.all([
      this.wechat.code2Session(code),
      this.wechat.getPhoneNumber(phoneCode),
    ]);
    this.logger.log(
      `[2/5] 微信返回 openid=${this.mask(openid)} phone=${this.maskPhone(phone)}`,
    );

    const nickname = dto.nickname?.trim() || DEFAULT_NICKNAME;

    this.logger.log('[3/5] 查询数据库是否已有用户');
    const existing = await this.prisma.user.findUnique({
      where: { openid },
    });

    if (existing) {
      this.logger.log(`[4/5] 老用户 id=${existing.id}，更新手机号`);
      const user = await this.prisma.user.update({
        where: { id: existing.id },
        data: {
          phone,
          nickname: existing.nickname || nickname,
        },
      });
      this.logger.log(`[5/5] 登录成功(老用户) id=${user.id}`);

      return {
        user: this.toPublicUser(user),
        isNewUser: false,
      };
    }

    this.logger.log('[4/5] 新用户，写入数据库');
    const user = await this.prisma.user.create({
      data: {
        openid,
        phone,
        nickname,
      },
    });
    this.logger.log(`[5/5] 注册成功(新用户) id=${user.id}`);

    return {
      user: this.toPublicUser(user),
      isNewUser: true,
    };
  }

  private mask(value: string): string {
    if (!value || value.length <= 8) return '***';
    return `${value.slice(0, 4)}...${value.slice(-4)}`;
  }

  private maskPhone(phone: string): string {
    if (!phone || phone.length < 7) return '***';
    return `${phone.slice(0, 3)}****${phone.slice(-4)}`;
  }

  private toPublicUser(user: {
    id: string;
    nickname: string | null;
    phone: string | null;
    avatar: string | null;
  }) {
    return {
      id: user.id,
      nickname: user.nickname ?? DEFAULT_NICKNAME,
      phone: user.phone,
      avatar: user.avatar,
    };
  }
}
