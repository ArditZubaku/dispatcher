import { GraphQLModule } from '@nestjs/graphql';
import { GQLContext } from './context.interface';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';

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
    context: (ctx: GQLContext) => {
      return {
        req: ctx.req,
        res: ctx.res,
      };
    },
  });
}
