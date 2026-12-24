import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { setupBootstrap } from '@dispatcher/nestjs';
import { GrpcConfig } from '@dispatcher/grpc';
import { GrpcOptions } from '@nestjs/microservices';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  await setupBootstrap(app);
  app.connectMicroservice<GrpcOptions>(GrpcConfig);
  app.startAllMicroservices();
}

void bootstrap();
