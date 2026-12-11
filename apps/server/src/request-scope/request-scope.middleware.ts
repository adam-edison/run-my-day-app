import { randomUUID } from 'node:crypto';

import { asValue } from 'awilix';
import type { Express, NextFunction, Request, Response } from 'express';

import type { AppContainer, RequestScope } from '../app.container';
import { REQUEST_ID_HEADER } from './request-scope.domain';

declare module 'express-serve-static-core' {
  interface Request {
    scope: RequestScope;
  }
}

export class RequestScopeMiddleware {
  private readonly appContainer: AppContainer;

  constructor({ appContainer }: { appContainer: AppContainer }) {
    this.appContainer = appContainer;
  }

  register(app: Express): void {
    app.use((request: Request, response: Response, next: NextFunction) =>
      this.createRequestScope(request, response, next)
    );
  }

  private createRequestScope(request: Request, response: Response, next: NextFunction): void {
    const requestId = randomUUID();

    const scope = this.appContainer.createScope();
    scope.register({ requestId: asValue(requestId) });
    request.scope = scope;

    response.set(REQUEST_ID_HEADER, requestId);

    next();
  }
}
