import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JobsModule } from './jobs/jobs.module';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { GQLContext } from '@dispatcher/common';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    JobsModule,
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
  ],
})
export class AppModule {}
