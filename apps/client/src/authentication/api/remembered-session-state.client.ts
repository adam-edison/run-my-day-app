import {
  KEPT_INPUT_OWNER_KEY,
  type KeptInputInterface,
  type RememberedSignInInterface,
  type SessionState,
  type SessionStateInterface,
} from '../authentication.domain';

export class RememberedSessionStateClient implements SessionStateInterface {
  private readonly session: SessionStateInterface;
  private readonly rememberedSignIn: RememberedSignInInterface;
  private readonly keptInput: KeptInputInterface;
  private rememberedState: SessionState | null = null;
  private isExpired = false;

  constructor(
    session: SessionStateInterface,
    rememberedSignIn: RememberedSignInInterface,
    keptInput: KeptInputInterface
  ) {
    this.session = session;
    this.rememberedSignIn = rememberedSignIn;
    this.keptInput = keptInput;
  }

  getSnapshot(): SessionState {
    const state = this.session.getSnapshot();
    return state === 'signed-out' && this.isExpired ? 'expired' : state;
  }

  getUserName(): string {
    return this.session.getUserName();
  }

  getUserId(): string | null {
    return this.session.getUserId();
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

    if (state === 'signed-in') {
      this.recordSignIn();
    }

    if (state === 'signed-out') {
      this.recordSignOut();
    }
  }

  private recordSignIn(): void {
    const userId = this.session.getUserId();
    const owner = this.keptInput.read(KEPT_INPUT_OWNER_KEY);

    if (owner !== undefined && owner !== userId) {
      this.keptInput.clear();
    }

    this.keptInput.keep(KEPT_INPUT_OWNER_KEY, userId);
    this.isExpired = false;
    this.rememberedSignIn.save();
  }

  private recordSignOut(): void {
    this.isExpired = this.rememberedSignIn.hasSignedIn();

    if (this.isExpired) {
      this.rememberedSignIn.expire();
      return;
    }

    this.keptInput.clear();
  }
}
