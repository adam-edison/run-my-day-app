import { EventEmitter } from 'node:events';

import type { Express, Request, RequestHandler, Response } from 'express';

import type { RequestScope } from '../../../src/app.container';

export class ExpressAppFake {
  readonly handlers: RequestHandler[] = [];

  use(handler: RequestHandler): void {
    this.handlers.push(handler);
  }
}

class UnflushedResponseFake extends EventEmitter {
  readonly statusCode = 200;
  readonly writableEnded = true;
  readonly writableFinished = false;
}

export function toExpressApp(appFake: ExpressAppFake): Express {
  return appFake as unknown as Express;
}

export function createUnflushedResponse(): Response {
  const response = new UnflushedResponseFake();
  return response as unknown as Response;
}

export function createRequestFake(scope: RequestScope): Request {
  const request = { method: 'GET', originalUrl: '/api/health', scope };
  return request as unknown as Request;
}
