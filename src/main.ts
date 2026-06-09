import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  app.enableCors();
  const port = process.env.PORT ?? 3000;
  await app.listen(port, '0.0.0.0');
  console.log(`[bootstrap] Nest 已启动 http://0.0.0.0:${port}`);
  console.log(
    `[bootstrap] WECHAT_MOCK=${process.env.WECHAT_MOCK ?? '(未设置)'} APP_ID=${process.env.WECHAT_APP_ID ? '已配置' : '未配置'}`,
  );
}
bootstrap();
