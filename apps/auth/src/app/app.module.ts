import { Module } from '@nestjs/common';
import { PrismaModule } from '@dispatcher/prisma';
import { PrismaService } from './prisma/prisma.service';
import { ConfigModule } from '@nestjs/config';
import { AppResolver } from './app.resolver';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { GraphQLModuleConfig } from '@dispatcher/graphql';
import { LoggerModule } from '@dispatcher/nestjs';

@Module({
  imports: [
    LoggerModule,
    PrismaModule.forRoot(PrismaService),
    ConfigModule.forRoot({ isGlobal: true }),
    GraphQLModuleConfig(),
    UserModule,
    AuthModule,
  ],
  providers: [AppResolver],
})
export class AppModule {}
