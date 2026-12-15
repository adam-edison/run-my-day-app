import type {
  BetterAuthAdapterInput,
  BetterAuthInterface,
  BetterAuthSessionSnapshot,
  SessionState,
  SessionStateInterface,
} from '../authentication.domain';

const UNAUTHORIZED_STATUS = 401;

export class SessionStateClient implements SessionStateInterface {
  private readonly betterAuth: BetterAuthInterface;
  private hasBeenSignedIn = false;

  constructor({ betterAuth }: BetterAuthAdapterInput) {
    this.betterAuth = betterAuth;
  }

  getSnapshot(): SessionState {
    const state = this.toSessionState(this.betterAuth.client.useSession.value);

    if (state === 'signed-in') {
      this.hasBeenSignedIn = true;
    }

    if (state === 'signed-out' && this.hasBeenSignedIn) {
      return 'expired';
    }

    return state;
  }

  getUserName(): string {
    const snapshot = this.betterAuth.client.useSession.value;
    return snapshot?.data?.user.name ?? '';
  }

  subscribe(onChange: () => void): () => void {
    return this.betterAuth.client.useSession.listen(onChange);
  }

  recheck(): void {
    this.betterAuth.client.$store.notify('$sessionSignal');
  }

  private toSessionState(snapshot: BetterAuthSessionSnapshot | undefined): SessionState {
    if (snapshot === undefined) {
      return 'unconfirmed';
    }

    const { data, error, isPending } = snapshot;

    if (error?.status === UNAUTHORIZED_STATUS) {
      return 'signed-out';
    }

    if (error !== null) {
      return 'unconfirmed';
    }

    if (data !== null) {
      return 'signed-in';
    }

    if (isPending) {
      return 'unconfirmed';
    }

    return 'signed-out';
  }
}
