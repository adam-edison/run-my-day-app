import { createAuthClient } from 'better-auth/client';

import type { BetterAuthClientInput, BetterAuthInterface } from '../authentication.domain';

export class BetterAuthClient implements BetterAuthInterface {
  readonly client: BetterAuthInterface['client'];

  constructor({ serverConnection }: BetterAuthClientInput) {
    this.client = createAuthClient({
      baseURL: serverConnection.serverOrigin,
      fetchOptions: { customFetchImpl: serverConnection.fetch.bind(serverConnection) },
    });
  }
}
