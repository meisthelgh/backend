import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService) {}

  getHello(): string {
    return 'Hello World!';
  }

  async createTestUser(openid?: string) {
    const user = await this.prisma.user.create({
      data: {
        openid: openid ?? `test_openid_${Date.now()}`,
        nickname: '测试用户',
        avatar: 'https://example.com/avatar.png',
      },
    });

    return { message: '用户插入成功', user };
  }

  async listUsers() {
    const users = await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return { count: users.length, users };
  }
}
