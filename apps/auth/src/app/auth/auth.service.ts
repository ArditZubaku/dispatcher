import { Injectable, UnauthorizedException } from '@nestjs/common';
import { Response } from 'express';
import { LoginInput } from './inputs';
import { UserService } from '../user/user.service';
import { compare } from 'bcryptjs';
import { ConfigService } from '@nestjs/config';
import { TokenPayload } from './interfaces';
import { JwtService } from '@nestjs/jwt';
import { type Prisma } from '../../generated/prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly cfgService: ConfigService,
    private readonly jwtService: JwtService,
  ) {}

  async login(input: LoginInput, res: Response<unknown, Record<string, unknown>>) {
    const user = await this.verifyUser(input.email, input.password);

    const expires = new Date();
    expires.setMilliseconds(
      expires.getTime() + parseInt(this.cfgService.getOrThrow('JWT_EXPIRATION_MS')),
    );

    const payload: TokenPayload = { userId: user.id };

    const accessToken = await this.jwtService.signAsync(payload);
    res.cookie('Authentication', accessToken, {
      httpOnly: true,
      expires: expires,
      secure: this.cfgService.get('NODE_ENV') === 'production',
    });

    return user;
  }

  private async verifyUser(email: string, password: string): Promise<Prisma.UserModel> {
    let user: Prisma.UserModel;

    try {
      user = await this.userService.getUser({ email });
    } catch {
      throw new UnauthorizedException('Credentials are not valid.');
    }

    const authenticated = await compare(password, user.password);
    if (!authenticated) {
      throw new UnauthorizedException('Credentials are not valid.');
    }

    return user;
  }
}
