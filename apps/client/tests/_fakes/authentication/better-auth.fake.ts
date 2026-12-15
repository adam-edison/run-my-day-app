import type { AuthenticationOutcome } from '@run-my-day/core/authentication';

import type {
  BetterAuthInterface,
  BetterAuthRequestResult,
  BetterAuthSessionSnapshot,
} from '../../../src/authentication/authentication.domain';
import { AuthenticationFake } from './authentication.fake';

export class BetterAuthFake implements BetterAuthInterface {
  readonly client: BetterAuthInterface['client'];
  private readonly session: { value: BetterAuthSessionSnapshot | undefined };
  private readonly authentication = new AuthenticationFake();
  private readonly listeners = new Set<() => void>();
  readonly notifiedSignals: string[] = [];

  constructor(snapshot: BetterAuthSessionSnapshot | undefined) {
    const useSession: BetterAuthInterface['client']['useSession'] = {
      value: snapshot,
      listen: onChange => {
        this.listeners.add(onChange);

        return () => {
          this.listeners.delete(onChange);
        };
      },
    };
    this.session = useSession;
    this.client = {
      signIn: {
        email: (credentials, { signal }) =>
          this.answerRequest(this.authentication.signIn(credentials, signal)),
      },
      signUp: {
        email: (account, { signal }) =>
          this.answerRequest(this.authentication.signUp(account, signal)),
      },
      signOut: ({ fetchOptions }) =>
        this.answerRequest(this.authentication.signOut(fetchOptions.signal)),
      useSession,
      $store: {
        notify: signal => {
          this.notifiedSignals.push(signal);
        },
      },
    };
  }

  endSession(): void {
    this.session.value = { data: null, isPending: false, error: null };
    for (const listener of this.listeners) {
      listener();
    }
  }

  private async answerRequest(
    request: Promise<AuthenticationOutcome>
  ): Promise<BetterAuthRequestResult> {
    const outcome = await request;
    if (outcome.type === 'refused') {
      const code = REFUSAL_CODES[outcome.reason];
      return { error: { code } };
    }

    const { signedInEmail } = this.authentication;
    const data = signedInEmail === null ? null : { user: { name: '', email: signedInEmail } };
    this.session.value = { data, isPending: false, error: null };
    for (const listener of this.listeners) {
      listener();
    }

    return { error: null };
  }
}

const REFUSAL_CODES = {
  wrongCredentials: 'INVALID_EMAIL_OR_PASSWORD',
  accountExists: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
  passwordTooShort: 'PASSWORD_TOO_SHORT',
  passwordTooLong: 'PASSWORD_TOO_LONG',
  other: undefined,
};
