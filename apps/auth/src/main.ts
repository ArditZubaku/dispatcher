import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { setupBootstrap } from '@dispatcher/nestjs';
import { GrpcConfig } from '@dispatcher/grpc';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const grpcUrl = app.get(ConfigService).getOrThrow<string>('AUTH_GRPC_SERVICE_URL');
  app.connectMicroservice(GrpcConfig(grpcUrl));
  await app.startAllMicroservices();
  await setupBootstrap(app);
}

void bootstrap();
