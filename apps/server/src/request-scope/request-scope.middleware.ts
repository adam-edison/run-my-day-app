import { randomUUID } from 'node:crypto';

import { asValue } from 'awilix';
import type { Express, NextFunction, Request, Response } from 'express';

import type { AppContainer } from '../container';

const REQUEST_ID_HEADER = 'X-Request-Id';

export function addRequestScope(app: Express, container: AppContainer): void {
  const createRequestScope = (request: Request, response: Response, next: NextFunction): void => {
    const requestId = randomUUID();
    const scope = container.createScope();
    scope.register({ requestId: asValue(requestId) });
    request.scope = scope;
    response.set(REQUEST_ID_HEADER, requestId);
    next();
  };

  app.use(createRequestScope);
}
