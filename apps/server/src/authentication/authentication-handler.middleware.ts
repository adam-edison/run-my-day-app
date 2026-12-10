import type { Express, Request, Response } from 'express';

import { AUTHENTICATION_PATH, type AuthenticationClientInterface } from './authentication.domain';

export class AuthenticationHandlerMiddleware {
  private readonly authenticationClient: AuthenticationClientInterface;

  constructor({ authenticationClient }: { authenticationClient: AuthenticationClientInterface }) {
    this.authenticationClient = authenticationClient;
  }

  register(app: Express): void {
    const respondWithAuthentication = (request: Request, response: Response): Promise<void> =>
      this.authenticationClient.handleRequest(request, response);

    app.all(`${AUTHENTICATION_PATH}/{*path}`, respondWithAuthentication);
  }
}
