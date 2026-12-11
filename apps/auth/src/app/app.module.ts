import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { AppResolver } from './app.resolver';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { GQLContext } from '@dispatcher/common';

@Module({
  imports: [
    PrismaModule,
    ConfigModule.forRoot({ isGlobal: true }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      graphiql: {
        url: '/graphql',
        shouldPersistHeaders: true,
        isHeadersEditorEnabled: true,
      },
      context: (ctx: GQLContext) => {
        return {
          req: ctx.req,
          res: ctx.res,
        };
      },
    }),
    UserModule,
    AuthModule,
  ],
  providers: [AppResolver],
})
export class AppModule {}
