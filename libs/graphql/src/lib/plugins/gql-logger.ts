import {
  ApolloServerPlugin,
  BaseContext,
  GraphQLRequestContext,
  GraphQLRequestListener,
} from '@apollo/server';
import { Logger } from '@nestjs/common';
import { performance } from 'node:perf_hooks';

export class GqlLoggingPlugin implements ApolloServerPlugin {
  private readonly logger = new Logger(GqlLoggingPlugin.name);

  async requestDidStart(
    reqCtx: GraphQLRequestContext<BaseContext>,
  ): Promise<void | GraphQLRequestListener<BaseContext>> {
    const start = performance.now();

    this.logger.log({
      headers: reqCtx.request.http?.headers,
      query: reqCtx.request.query,
      variables: reqCtx.request.variables,
    });

    return {
      willSendResponse: async (resCtx) => {
        const duration = performance.now() - start;

        this.logger.log({
          query: resCtx.request.query,
          statusCode: resCtx.response.http.status || -1,
          duration: `${Math.round(duration)}ms`,
        });
      },
    };
  }
}
