import { Controller, UseGuards } from '@nestjs/common';
import { Observable } from 'rxjs';
import {
  AuthServiceControllerMethods,
  AuthenticateRequest,
  AuthenticateResponse,
  AuthServiceController,
} from 'types/proto/auth';
import { JwtAuthGuard } from './guards';
import { UserService } from '../user/user.service';
import { TokenPayload } from './interfaces';

@Controller()
@AuthServiceControllerMethods()
export class AuthController implements AuthServiceController {
  constructor(private readonly usersService: UserService) {}

  @UseGuards(JwtAuthGuard)
  authenticate(
    request: AuthenticateRequest & { user: TokenPayload },
  ): Promise<AuthenticateResponse> | Observable<AuthenticateResponse> | AuthenticateResponse {
    return this.usersService.getUser({ id: request.user.userId });
  }
}
