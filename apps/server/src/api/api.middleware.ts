import { RPC_PATH } from '@run-my-day/core/contract';
import type { Express, NextFunction, Request, Response } from 'express';

import { REST_PATH } from './api.domain';
import type { OrpcClient } from './orpc.client';

export class ApiMiddleware {
  private readonly orpcClient: OrpcClient;

  constructor({ orpcClient }: { orpcClient: OrpcClient }) {
    this.orpcClient = orpcClient;
  }

  register(app: Express): void {
    this.mount(app, RPC_PATH);
    this.mount(app, REST_PATH);
  }

  private mount(app: Express, prefix: typeof RPC_PATH | typeof REST_PATH): void {
    app.use(`${prefix}{/*path}`, (request, response, next) =>
      this.dispatch(request, response, next, prefix)
    );
  }

  private async dispatch(
    request: Request,
    response: Response,
    next: NextFunction,
    prefix: typeof RPC_PATH | typeof REST_PATH
  ): Promise<void> {
    const context = { scope: request.scope, headers: request.headers };
    const matched = await this.orpcClient.didHandle(request, response, { prefix, context });
    if (!matched) {
      next();
    }
  }
}
