import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { setupBootstrap } from '@dispatcher/nestjs';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  await setupBootstrap(app);
}

void bootstrap();
