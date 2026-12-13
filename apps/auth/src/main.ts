import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { GrpcConfig, setupBootstrap } from '@dispatcher/common';
import { GrpcOptions } from '@nestjs/microservices';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await setupBootstrap(app);
  app.connectMicroservice<GrpcOptions>(GrpcConfig);
  app.startAllMicroservices();
}

void bootstrap();
