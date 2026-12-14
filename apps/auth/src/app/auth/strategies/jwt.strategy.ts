import { Request } from 'express';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { TokenPayload } from '../interfaces';
import { AuthenticateRequest } from '@dispatcher/grpc';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(cfgService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request | AuthenticateRequest) => {
          if ('cookies' in request) {
            return request.cookies?.Authentication;
          }
          return request.token;
        },
      ]),
      secretOrKey: cfgService.getOrThrow('JWT_SECRET'),
    });
  }

  validate(payload: TokenPayload): TokenPayload {
    return payload;
  }
}
