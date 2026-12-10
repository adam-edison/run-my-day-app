import type { Express } from 'express';

import { AUTHENTICATION_PATH, type AuthenticationClientInterface } from './authentication.domain';

export class AuthenticationHandlerMiddleware {
  private readonly authenticationClient: AuthenticationClientInterface;

  constructor({ authenticationClient }: { authenticationClient: AuthenticationClientInterface }) {
    this.authenticationClient = authenticationClient;
  }

  register(app: Express): void {
    const { authenticationClient } = this;
    app.all(
      `${AUTHENTICATION_PATH}/{*path}`,
      authenticationClient.handleRequest.bind(authenticationClient)
    );
  }
}
