import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { setupBootstrap } from '@dispatcher/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await setupBootstrap(app);
}

void bootstrap();
