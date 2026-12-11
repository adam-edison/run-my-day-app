import { ServerRequestError } from '../../server-connection/server-connection.error';

import type {
  AuthenticationInterface,
  AuthenticationOutcome,
  BetterAuthAdapterInput,
  BetterAuthErrorCode,
  BetterAuthInterface,
  BetterAuthRequestResult,
  NewAccount,
  RefusalReason,
  SignInCredentials,
} from '../authentication.domain';

export class AuthenticationClient implements AuthenticationInterface {
  private readonly betterAuth: BetterAuthInterface;

  constructor({ betterAuth }: BetterAuthAdapterInput) {
    this.betterAuth = betterAuth;
  }

  signIn(credentials: SignInCredentials, signal?: AbortSignal): Promise<AuthenticationOutcome> {
    return this.toAuthenticationOutcome(
      this.betterAuth.client.signIn.email(credentials, { signal })
    );
  }

  signUp(account: NewAccount, signal?: AbortSignal): Promise<AuthenticationOutcome> {
    return this.toAuthenticationOutcome(this.betterAuth.client.signUp.email(account, { signal }));
  }

  signOut(signal?: AbortSignal): Promise<AuthenticationOutcome> {
    return this.toAuthenticationOutcome(
      this.betterAuth.client.signOut({ fetchOptions: { signal } })
    );
  }

  private async toAuthenticationOutcome(
    request: Promise<BetterAuthRequestResult>
  ): Promise<AuthenticationOutcome> {
    let result: BetterAuthRequestResult;
    try {
      result = await request;
    } catch (error) {
      if (!(error instanceof ServerRequestError)) {
        throw error;
      }

      return { kind: 'serverUnreachable' };
    }

    if (result.error === null) {
      return { kind: 'succeeded' };
    }

    return { kind: 'refused', reason: this.toRefusalReason(result.error.code) };
  }

  private toRefusalReason(code: string | undefined): RefusalReason {
    switch (code) {
      case 'INVALID_EMAIL_OR_PASSWORD' satisfies BetterAuthErrorCode:
        return 'wrongCredentials';
      case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' satisfies BetterAuthErrorCode:
        return 'accountExists';
      default:
        return 'other';
    }
  }
}
