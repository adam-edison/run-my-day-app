import type {
  RememberedSignInInterface,
  SessionState,
  SessionStateInterface,
} from '../authentication.domain';

export class RememberedSessionStateClient implements SessionStateInterface {
  private readonly session: SessionStateInterface;
  private readonly rememberedSignIn: RememberedSignInInterface;
  private rememberedState: SessionState | null = null;
  private wasSignedIn = false;
  private isExpired = false;

  constructor(session: SessionStateInterface, rememberedSignIn: RememberedSignInInterface) {
    this.session = session;
    this.rememberedSignIn = rememberedSignIn;
  }

  getSnapshot(): SessionState {
    const state = this.session.getSnapshot();
    return state === 'signed-out' && this.isExpired ? 'expired' : state;
  }

  getUserName(): string {
    return this.session.getUserName();
  }

  subscribe(onChange: () => void): () => void {
    this.rememberCurrentSession();

    return this.session.subscribe(() => {
      this.rememberCurrentSession();
      onChange();
    });
  }

  private rememberCurrentSession(): void {
    const state = this.session.getSnapshot();

    if (state === this.rememberedState) {
      return;
    }

    this.rememberedState = state;
    this.recordExpiry(state);
    this.rememberSession(state);
  }

  private recordExpiry(state: SessionState): void {
    if (state === 'signed-in') {
      this.wasSignedIn = true;
      this.isExpired = false;
    }

    if (state === 'signed-out') {
      this.isExpired = this.wasSignedIn && this.rememberedSignIn.isSaved();
      this.wasSignedIn = false;
    }
  }

  private rememberSession(state: SessionState): void {
    if (state === 'signed-in') {
      this.rememberedSignIn.save();
    }

    if (state === 'signed-out') {
      this.rememberedSignIn.remove();
    }
  }
}
