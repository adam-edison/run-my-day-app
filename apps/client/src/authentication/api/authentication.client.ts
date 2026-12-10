import { createAuthClient } from 'better-auth/client';

import { isServerRequestFailure } from '../../server-connection/server-connection.error';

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

  constructor({ serverConnection }: AuthenticationClientInput) {
    this.client = createAuthClient({
      baseURL: serverConnection.serverOrigin,
      fetchOptions: { customFetchImpl: serverConnection.fetch.bind(serverConnection) },
    });
    const session = this.client.useSession;
    this.session = {
      getSnapshot() {
        return session.value ?? initialSession;
      },
      subscribe(onChange) {
        return session.listen(onChange);
      },
    };
  }

  signIn(credentials: SignInCredentials, signal?: AbortSignal): Promise<AuthenticationResult> {
    return toAuthenticationResult(this.client.signIn.email(credentials, { signal }), signal);
  }

  signUp(account: NewAccount, signal?: AbortSignal): Promise<AuthenticationResult> {
    return toAuthenticationResult(this.client.signUp.email(account, { signal }), signal);
  }

  signOut(signal?: AbortSignal): Promise<AuthenticationResult> {
    return toAuthenticationResult(this.client.signOut({ fetchOptions: { signal } }), signal);
  }
}

async function toAuthenticationResult(
  request: Promise<{ error: { message?: string; statusText: string } | null }>,
  signal?: AbortSignal
): Promise<AuthenticationResult> {
  try {
    const { error } = await request;
    return {
      errorMessage: error
        ? error.message || error.statusText || 'The server could not complete the request.'
        : null,
    };
  } catch (error) {
    if (signal?.aborted && error === signal.reason) throw error;
    if (isServerRequestFailure(error)) return { serverUnreachable: true };
    throw error;
  }
}
