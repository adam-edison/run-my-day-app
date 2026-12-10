import { createAuthClient } from 'better-auth/client';

import { fetchWithDeadline } from '../../server-connection/api/server-fetch.client';

import type {
  AuthenticationClientInput,
  AuthenticationClientInterface,
  AuthenticationResult,
  NewAccount,
  SessionValidityCheck,
  SignInCredentials,
} from '../authentication.domain';

const initialSession: SessionValidityCheck = { data: null, isPending: true, error: null };

export class AuthenticationClient implements AuthenticationClientInterface {
  private readonly client: ReturnType<typeof createAuthClient>;
  readonly session: AuthenticationClientInterface['session'];

  constructor({ serverOrigin }: AuthenticationClientInput) {
    this.client = createAuthClient({
      baseURL: serverOrigin,
      fetchOptions: { customFetchImpl: fetchWithDeadline },
    });
    const session = this.client.useSession;
    this.session = {
      getSnapshot: () => session.value ?? initialSession,
      subscribe: onChange => session.listen(onChange),
    };
  }

  signIn(credentials: SignInCredentials, signal?: AbortSignal): Promise<AuthenticationResult> {
    return this.client.signIn.email(credentials, { signal });
  }

  signUp(account: NewAccount, signal?: AbortSignal): Promise<AuthenticationResult> {
    return this.client.signUp.email(account, { signal });
  }

  signOut(signal?: AbortSignal): Promise<AuthenticationResult> {
    return this.client.signOut({ fetchOptions: { signal } });
  }
}
