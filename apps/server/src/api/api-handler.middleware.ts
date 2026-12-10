import type { IncomingMessage, ServerResponse } from 'node:http';

import { OpenAPIHandler } from '@orpc/openapi/node';
import { onError, ORPCError } from '@orpc/server';
import { RPCHandler } from '@orpc/server/node';
import { SimpleCsrfProtectionHandlerPlugin } from '@orpc/server/plugins';
import type { Express, NextFunction, Request, Response } from 'express';

import type { LoggerClientInterface } from '../logging/logging.domain';
import { REST_PATH, RPC_PATH } from './api.domain';
import type { ApiContext } from './api.domain';
import type { ApiRouter } from './api.router';

const FIRST_SERVER_ERROR_STATUS = 500;

interface ApiHandleOptions {
  prefix: `/${string}`;
  context: ApiContext;
}

interface ApiHandler {
  handle(
    request: IncomingMessage,
    response: ServerResponse,
    options: ApiHandleOptions
  ): Promise<{ matched: boolean }>;
}

interface ApiHandlerMiddlewareInput {
  apiRouter: ApiRouter;
  loggerClient: LoggerClientInterface;
}

interface ApiMount {
  app: Express;
  prefix: `/${string}`;
  handler: ApiHandler;
}

export class ApiHandlerMiddleware {
  private readonly rpcHandler: ApiHandler;
  private readonly restHandler: ApiHandler;
  private readonly loggerClient: LoggerClientInterface;

  constructor({ apiRouter, loggerClient }: ApiHandlerMiddlewareInput) {
    const csrfPlugin = new SimpleCsrfProtectionHandlerPlugin<ApiContext>({
      exclude: ({ path }) => apiRouter.csrfExemptPaths.includes(path.join('.')),
    });
    this.rpcHandler = new RPCHandler(apiRouter.router, {
      interceptors: [onError(error => this.reportServerError(error))],
      plugins: [csrfPlugin],
    });
    this.restHandler = new OpenAPIHandler(apiRouter.router, {
      interceptors: [onError(error => this.reportServerError(error))],
      plugins: [csrfPlugin],
    });
    this.loggerClient = loggerClient;
  }

  register(app: Express): void {
    this.mount({ app, prefix: RPC_PATH, handler: this.rpcHandler });
    this.mount({ app, prefix: REST_PATH, handler: this.restHandler });
  }

  private async handle(
    request: Request,
    response: Response,
    next: NextFunction,
    mount: ApiMount
  ): Promise<void> {
    const context = { scope: request.scope, headers: request.headers };
    const { matched } = await mount.handler.handle(request, response, {
      prefix: mount.prefix,
      context,
    });

    if (!matched) {
      next();
    }
  }

  private mount(mount: ApiMount): void {
    const runApiHandler = (request: Request, response: Response, next: NextFunction) =>
      this.handle(request, response, next, mount);
    mount.app.use(`${mount.prefix}{/*path}`, runApiHandler);
  }

  private reportServerError(error: unknown): void {
    if (isClientError(error)) {
      return;
    }

    this.loggerClient.error(error, 'API procedure failed');
  }
}

function isClientError(error: unknown): boolean {
  if (!(error instanceof ORPCError)) {
    return false;
  }

  return error.status < FIRST_SERVER_ERROR_STATUS;
}
