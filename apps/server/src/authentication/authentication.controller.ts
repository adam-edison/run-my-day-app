import type { Express, Request, Response } from 'express';

import type { AuthenticationClientInterface } from './authentication.domain';

export class AuthenticationController {
  private readonly authenticationClient: AuthenticationClientInterface;

  constructor({ authenticationClient }: { authenticationClient: AuthenticationClientInterface }) {
    this.authenticationClient = authenticationClient;
  }

  register(app: Express): void {
    const anyAuthenticationPath = '/api/auth/{*path}';
    const respondWithAuthentication = (request: Request, response: Response): Promise<void> =>
      this.authenticationClient.handleRequest(request, response);

    app.all(anyAuthenticationPath, respondWithAuthentication);
  }
}
