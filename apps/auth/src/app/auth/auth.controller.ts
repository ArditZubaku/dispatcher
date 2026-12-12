import { Controller } from '@nestjs/common';
import { Observable } from 'rxjs';
import {
  AuthServiceControllerMethods,
  AuthenticateRequest,
  AuthenticateResponse,
  AuthServiceController,
} from 'types/proto/auth';

@Controller()
@AuthServiceControllerMethods()
export class AuthController implements AuthServiceController {
  authenticate(
    _request: AuthenticateRequest,
  ): Promise<AuthenticateResponse> | Observable<AuthenticateResponse> | AuthenticateResponse {
    return {} as any;
  }
}
