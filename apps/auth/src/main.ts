import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { ConfigService } from '@nestjs/config';
import { GrpcOptions } from '@nestjs/microservices';
import cookieParser from 'cookie-parser';
import { GrpcConfig } from '@dispatcher/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const globalPrefix = 'api';

  app.enableShutdownHooks();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  app.setGlobalPrefix(globalPrefix);
  app.use(cookieParser());

  const cfgService = app.get(ConfigService);
  const port = cfgService.getOrThrow('PORT');
  app.connectMicroservice<GrpcOptions>(GrpcConfig);

  await Promise.allSettled([app.startAllMicroservices(), app.listen(port)]);

  // Set when Nx waits for this server to be ready
  if (cfgService.get('NX_READY_SIGNAL_SOCKET')) {
    try {
      // Function keeps TypeScript and bundlers from rewriting or bundling the import
      const load = new Function('s', 'return import(s)') as (
        s: string,
      ) => Promise<{ emitReadySignal(server: unknown): boolean }>;
      (await load('@nx/js/ready-signal')).emitReadySignal(app.getHttpServer());
    } catch {
      // @nx/js isn't installed
    }
  }
  Logger.log(`🚀 Application is running on: http://localhost:${port}/${globalPrefix}`);
}

void bootstrap();
