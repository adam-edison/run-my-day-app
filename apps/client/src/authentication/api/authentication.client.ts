import type {
  AuthenticationInterface,
  AuthenticationOutcome,
  NewAccount,
  RefusalReason,
  SignInCredentials,
} from '@run-my-day/core/authentication';

import { ServerRequestError } from '../../server-connection/server-connection.error';
import type {
  BetterAuthAdapterInput,
  BetterAuthErrorCode,
  BetterAuthInterface,
  BetterAuthRequestResult,
} from '../authentication.domain';

const REFUSAL_BY_CODE = new Map<string, RefusalReason>([
  ['INVALID_EMAIL_OR_PASSWORD' satisfies BetterAuthErrorCode, 'wrongCredentials'],
  ['USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' satisfies BetterAuthErrorCode, 'accountExists'],
  ['PASSWORD_TOO_SHORT' satisfies BetterAuthErrorCode, 'passwordTooShort'],
  ['PASSWORD_TOO_LONG' satisfies BetterAuthErrorCode, 'passwordTooLong'],
]);

export class AuthenticationClient implements AuthenticationInterface {
  private readonly betterAuth: BetterAuthInterface;

  constructor({ betterAuth }: BetterAuthAdapterInput) {
    this.betterAuth = betterAuth;
  }

  signIn(credentials: SignInCredentials, signal?: AbortSignal): Promise<AuthenticationOutcome> {
    const request = this.betterAuth.client.signIn.email(credentials, { signal });
    return this.attemptRequest(request);
  }

  signUp(account: NewAccount, signal?: AbortSignal): Promise<AuthenticationOutcome> {
    const request = this.betterAuth.client.signUp.email(account, { signal });
    return this.attemptRequest(request);
  }

  signOut(signal?: AbortSignal): Promise<AuthenticationOutcome> {
    const request = this.betterAuth.client.signOut({ fetchOptions: { signal } });
    return this.attemptRequest(request);
  }

  private async attemptRequest(
    request: Promise<BetterAuthRequestResult>
  ): Promise<AuthenticationOutcome> {
    try {
      const result = await request;

      return this.toAnsweredOutcome(result);
    } catch (error) {
      return this.toUnreachableOutcome(error);
    }
  }

  private toAnsweredOutcome(result: BetterAuthRequestResult): AuthenticationOutcome {
    if (result.error === null) {
      return { type: 'succeeded' };
    }

    const reason = this.toRefusalReason(result.error.code);
    return { type: 'refused', reason };
  }

  private toUnreachableOutcome(error: unknown): AuthenticationOutcome {
    if (error instanceof ServerRequestError) {
      return { type: 'serverUnreachable' };
    }

    throw error;
  }

  private toRefusalReason(code: string | undefined): RefusalReason {
    if (code === undefined) {
      return 'other';
    }

    return REFUSAL_BY_CODE.get(code) ?? 'other';
  }
}
