import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { WechatModule } from '../wechat/wechat.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Module({
  imports: [
    WechatModule,
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET ?? 'yayue-dev-jwt-secret',
      signOptions: {
        expiresIn: (process.env.JWT_EXPIRES_IN ?? '7d') as `${number}d`,
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
