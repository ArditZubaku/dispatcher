import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import { Logger } from 'nestjs-pino';

export async function setupBootstrap(app: INestApplication) {
  const globalPrefix = 'api';

  app.enableShutdownHooks();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  app.setGlobalPrefix(globalPrefix);
  app.use(cookieParser());

  const logger = app.get(Logger);
  app.useLogger(logger);

  const cfgService = app.get(ConfigService);
  const port = cfgService.getOrThrow('PORT');
  await app.listen(port);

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

  logger.log(`🚀 Application is running on: http://localhost:${port}/${globalPrefix}`);
}
