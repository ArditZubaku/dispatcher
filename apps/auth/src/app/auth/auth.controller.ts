import { Controller, UseGuards, UseInterceptors } from '@nestjs/common';
import { Observable } from 'rxjs';
import { JwtAuthGuard } from './guards';
import { UserService } from '../user/user.service';
import { TokenPayload } from './interfaces';
import {
  AuthenticateRequest,
  AuthenticateResponse,
  AuthServiceController,
  AuthServiceControllerMethods,
  GrpcLoggingInterceptor,
} from '@dispatcher/grpc';

@Controller()
@AuthServiceControllerMethods()
@UseInterceptors(GrpcLoggingInterceptor)
export class AuthController implements AuthServiceController {
  constructor(private readonly usersService: UserService) {}

  @UseGuards(JwtAuthGuard)
  authenticate(
    request: AuthenticateRequest & { user: TokenPayload },
  ): Promise<AuthenticateResponse> | Observable<AuthenticateResponse> | AuthenticateResponse {
    return this.usersService.getUser({ id: request.user.userId });
  }
}
