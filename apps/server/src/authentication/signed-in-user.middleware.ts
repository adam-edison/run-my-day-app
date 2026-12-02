import { asValue } from 'awilix';
import type { Express, NextFunction, Request, Response } from 'express';

import { API_PATHS } from '../api/api-paths';
import {
  type AuthenticationClientInterface,
  checkUnauthorizedError,
} from './authentication.domain';

export class SignedInUserMiddleware {
  private readonly authenticationClient: AuthenticationClientInterface;

  constructor({ authenticationClient }: { authenticationClient: AuthenticationClientInterface }) {
    this.authenticationClient = authenticationClient;
  }

  register(app: Express): void {
    const setSignedInUser = (
      request: Request,
      _response: Response,
      next: NextFunction
    ): Promise<void> => this.setSignedInUser(request, next);

    app.use(API_PATHS, setSignedInUser);
  }

  async setSignedInUser(request: Request, next: NextFunction): Promise<void> {
    try {
      const signedInUser = await this.authenticationClient.findSignedInUserOrThrow(request.headers);
      request.scope.register({ signedInUser: asValue(signedInUser) });
    } catch (error) {
      checkUnauthorizedError(error);
    }

    next();
  }
}
