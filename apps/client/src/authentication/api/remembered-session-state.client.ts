import type {
  RememberedSignInInterface,
  SessionState,
  SessionStateInterface,
} from '../authentication.domain';

export class RememberedSessionStateClient implements SessionStateInterface {
  private readonly session: SessionStateInterface;
  private readonly rememberedSignIn: RememberedSignInInterface;
  private rememberedState: SessionState | null = null;

  constructor(session: SessionStateInterface, rememberedSignIn: RememberedSignInInterface) {
    this.session = session;
    this.rememberedSignIn = rememberedSignIn;
  }

  getSnapshot(): SessionState {
    return this.session.getSnapshot();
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
    this.rememberSession(state);
  }

  private rememberSession(state: SessionState): void {
    if (state === 'signed-in') {
      this.rememberedSignIn.save();
    }

    if (state === 'signed-out' || state === 'expired') {
      this.rememberedSignIn.remove();
    }
  }
}
