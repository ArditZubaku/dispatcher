import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { GQLContext } from './context.interface';
import { GqlLoggingPlugin } from './plugins';

export function GraphQLModuleConfig(isProduction = false) {
  return GraphQLModule.forRoot<ApolloDriverConfig>({
    driver: ApolloDriver,
    autoSchemaFile: true,
    graphiql: isProduction
      ? false
      : {
          url: '/graphql',
          shouldPersistHeaders: true,
          isHeadersEditorEnabled: true,
        },
    plugins: [new GqlLoggingPlugin()],
    context: (ctx: GQLContext) => {
      return {
        req: ctx.req,
        res: ctx.res,
      };
    },
  });
}
