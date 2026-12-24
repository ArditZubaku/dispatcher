import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { ClientGrpc } from '@nestjs/microservices';
import { catchError, map, Observable, of } from 'rxjs';
import { AUTH_PACKAGE_NAME, AUTH_SERVICE_NAME, AuthServiceClient } from '@dispatcher/grpc';
import { GQLContext } from '../context.interface';

@Injectable()
export class GqlAuthGuard implements CanActivate, OnModuleInit {
  private readonly logger = new Logger(GqlAuthGuard.name);
  private authClient!: AuthServiceClient;

  constructor(@Inject(AUTH_PACKAGE_NAME) private readonly grpcClient: ClientGrpc) {}

  onModuleInit() {
    this.authClient = this.grpcClient.getService(AUTH_SERVICE_NAME);
  }

  canActivate(context: ExecutionContext): boolean | Promise<boolean> | Observable<boolean> {
    const token = this.getRequest(context).cookies?.Authentication;
    if (!token) {
      return false;
    }

    return this.authClient.authenticate({ token }).pipe(
      map((response) => {
        this.getRequest(context).user = response;
        return !!response;
      }),
      catchError((err) => {
        this.logger.error(err);
        return of(false);
      }),
    );
  }

  private getRequest(context: ExecutionContext) {
    return GqlExecutionContext.create(context).getContext<GQLContext>().req;
  }
}
