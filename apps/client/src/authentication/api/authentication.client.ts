import { isServerRequestFailure } from '../../server-connection/server-connection.error';

import type {
  AuthenticationInterface,
  AuthenticationResult,
  BetterAuthAdapterInput,
  BetterAuthInterface,
  BetterAuthRequestResult,
  NewAccount,
  SignInCredentials,
} from '../authentication.domain';

export class AuthenticationClient implements AuthenticationInterface {
  private readonly betterAuth: BetterAuthInterface;

  constructor({ betterAuth }: BetterAuthAdapterInput) {
    this.betterAuth = betterAuth;
  }

  signIn(credentials: SignInCredentials, signal?: AbortSignal): Promise<AuthenticationResult> {
    return this.toAuthenticationResult(
      this.betterAuth.client.signIn.email(credentials, { signal }),
      signal
    );
  }

  signUp(account: NewAccount, signal?: AbortSignal): Promise<AuthenticationResult> {
    return this.toAuthenticationResult(
      this.betterAuth.client.signUp.email(account, { signal }),
      signal
    );
  }

  signOut(signal?: AbortSignal): Promise<AuthenticationResult> {
    return this.toAuthenticationResult(
      this.betterAuth.client.signOut({ fetchOptions: { signal } }),
      signal
    );
  }

  private async toAuthenticationResult(
    request: Promise<BetterAuthRequestResult>,
    signal?: AbortSignal
  ): Promise<AuthenticationResult> {
    try {
      const { error } = await request;

      if (error === null) {
        return { errorMessage: null };
      }

      return {
        errorMessage:
          error.message || error.statusText || 'The server could not complete the request.',
      };
    } catch (error) {
      if (signal?.aborted && error === signal.reason) {
        throw error;
      }

      if (isServerRequestFailure(error)) {
        return { serverUnreachable: true };
      }

      throw error;
    }
  }
}
