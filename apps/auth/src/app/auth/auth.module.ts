import { Module } from '@nestjs/common';
import { AuthResolver } from './auth.resolver';
import { AuthService } from './auth.service';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: (cfgService: ConfigService) => {
        return {
          secret: cfgService.getOrThrow('AUTH_JWT_SECRET'),
          signOptions: {
            expiresIn: cfgService.getOrThrow('AUTH_JWT_EXPIRATION_MS'),
          },
        };
      },
      inject: [ConfigService],
    }),
  ],
  providers: [AuthResolver, AuthService],
})
export class AuthModule {}
