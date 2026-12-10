import { createAuthClient } from 'better-auth/client';

import { isServerRequestFailure } from '../../server-connection/server-connection.error';

import type {
  AuthenticationClientInput,
  AuthenticationInterface,
  AuthenticationResult,
  NewAccount,
  SessionState,
  SignInCredentials,
} from '../authentication.domain';

const UNAUTHORIZED_STATUS = 401;

export class AuthenticationClient implements AuthenticationInterface {
  private readonly client: ReturnType<typeof createAuthClient>;
  readonly session: AuthenticationInterface['session'];

  constructor({ serverConnection }: AuthenticationClientInput) {
    this.client = createAuthClient({
      baseURL: serverConnection.serverOrigin,
      fetchOptions: { customFetchImpl: serverConnection.fetch.bind(serverConnection) },
    });
    const session = this.client.useSession;
    this.session = {
      getSnapshot(): SessionState {
        const check = session.value;
        if (check === undefined) return 'unconfirmed';
        const { data, isPending, error } = check;
        if (error !== null) {
          return error.status === UNAUTHORIZED_STATUS ? 'signed-out' : 'unconfirmed';
        }
        if (data !== null) return 'signed-in';
        return isPending ? 'unconfirmed' : 'signed-out';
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
