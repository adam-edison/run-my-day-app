import type { IncomingMessage, ServerResponse } from 'node:http';

import { OpenAPIHandler } from '@orpc/openapi/node';
import { onError, ORPCError } from '@orpc/server';
import { BodyLimitPlugin, RPCHandler, type RPCHandlerOptions } from '@orpc/server/node';
import { SimpleCsrfProtectionHandlerPlugin } from '@orpc/server/plugins';
import { RPC_PATH } from '@run-my-day/core/contract';
import { IMAGE_UPLOAD_MAX_REQUEST_BYTES } from '@run-my-day/core/task-image';

import type { LoggerClientInterface } from '../logging/logging.domain';
import type { ApiContext, REST_PATH } from './api.domain';
import type { ApiRouter } from './api.router';

const FIRST_SERVER_ERROR_STATUS = 500;

interface OrpcClientInput {
  apiRouter: ApiRouter;
  loggerClient: LoggerClientInterface;
}

export class OrpcClient {
  private readonly rpc;
  private readonly rest;
  private readonly loggerClient: LoggerClientInterface;

  constructor({ apiRouter, loggerClient }: OrpcClientInput) {
    this.loggerClient = loggerClient;
    const options = this.createOptions(apiRouter);
    this.rpc = new RPCHandler(apiRouter.router, options);
    this.rest = new OpenAPIHandler(apiRouter.router, options);
  }

  async didHandle(
    request: IncomingMessage,
    response: ServerResponse,
    options: { prefix: typeof RPC_PATH | typeof REST_PATH; context: ApiContext }
  ): Promise<boolean> {
    const protocol = options.prefix === RPC_PATH ? this.rpc : this.rest;
    const result = await protocol.handle(request, response, options);
    return result.matched;
  }

  private createOptions(apiRouter: ApiRouter): RPCHandlerOptions<ApiContext> {
    const csrfPlugin = new SimpleCsrfProtectionHandlerPlugin<ApiContext>({
      exclude: ({ path }) => {
        const procedurePath = path.join('.');
        return apiRouter.csrfExemptPaths.includes(procedurePath);
      },
    });

    return {
      interceptors: [onError(this.reportServerError.bind(this))],
      plugins: [csrfPlugin, new BodyLimitPlugin({ maxBodySize: IMAGE_UPLOAD_MAX_REQUEST_BYTES })],
    };
  }

  private reportServerError(error: unknown): void {
    if (this.isClientError(error)) {
      return;
    }

    this.loggerClient.error(error, 'API procedure failed');
  }

  private isClientError(error: unknown): boolean {
    if (!(error instanceof ORPCError)) {
      return false;
    }

    return error.status < FIRST_SERVER_ERROR_STATUS;
  }
}
