import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { Observable, tap } from 'rxjs';

@Injectable()
export class GrpcLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(GrpcLoggingInterceptor.name);

  intercept(
    ctx: ExecutionContext,
    next: CallHandler<any>,
  ): Observable<any> | Promise<Observable<any>> {
    const className = ctx.getHandler().name;
    const args = ctx.getArgs().at(0);

    const start = performance.now();

    const reqId = randomUUID();

    this.logger.log({
      className,
      reqId,
      args,
    });

    return next.handle().pipe(
      tap((_res) => {
        const end = Math.round(performance.now() - start);
        this.logger.log({
          reqId,
          className,
          duration: `${end}ms`,
        });
      }),
    );
  }
}
