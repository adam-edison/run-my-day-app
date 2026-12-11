import type {
  AuthenticationInterface,
  AuthenticationOutcome,
  NewAccount,
  SignInCredentials,
} from '@run-my-day/core/authentication';

export class AuthenticationFake implements AuthenticationInterface {
  readonly signInRequests: { credentials: SignInCredentials; signal?: AbortSignal }[] = [];
  readonly signUpRequests: { account: NewAccount; signal?: AbortSignal }[] = [];
  signedInEmail: string | null = null;
  private readonly accounts = new Map<string, SignInCredentials>();

  constructor(accounts: readonly SignInCredentials[] = []) {
    for (const account of accounts) {
      this.accounts.set(account.email, { ...account });
    }
  }

  async signIn(
    credentials: SignInCredentials,
    signal?: AbortSignal
  ): Promise<AuthenticationOutcome> {
    this.signInRequests.push({ credentials: { ...credentials }, signal });
    const reachable = await this.isServerReachable();
    signal?.throwIfAborted();

    if (!reachable) {
      return { kind: 'serverUnreachable' };
    }

    const account = this.accounts.get(credentials.email);
    if (account?.password !== credentials.password) {
      return { kind: 'refused', reason: 'wrongCredentials' };
    }

    this.signedInEmail = credentials.email;
    return { kind: 'succeeded' };
  }

  async signUp(account: NewAccount, signal?: AbortSignal): Promise<AuthenticationOutcome> {
    this.signUpRequests.push({ account: { ...account }, signal });
    const reachable = await this.isServerReachable();
    signal?.throwIfAborted();

    if (!reachable) {
      return { kind: 'serverUnreachable' };
    }

    if (this.accounts.has(account.email)) {
      return { kind: 'refused', reason: 'accountExists' };
    }

    this.accounts.set(account.email, { ...account });
    this.signedInEmail = account.email;
    return { kind: 'succeeded' };
  }

  async signOut(signal?: AbortSignal): Promise<AuthenticationOutcome> {
    const reachable = await this.isServerReachable();
    signal?.throwIfAborted();

    if (!reachable) {
      return { kind: 'serverUnreachable' };
    }

    this.signedInEmail = null;
    return { kind: 'succeeded' };
  }

  protected async isServerReachable(): Promise<boolean> {
    return true;
  }
}
