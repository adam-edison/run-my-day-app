import type {
  SessionState,
  SessionStateInterface,
} from '../../../src/authentication/authentication.domain';

export class SessionFake implements SessionStateInterface {
  private state: SessionState;
  private readonly listeners = new Set<() => void>();

  private readonly userName: string;
  private userId: string;

  constructor(initialState: SessionState, userName = '', userId = 'ada') {
    this.state = initialState;
    this.userName = userName;
    this.userId = userId;
  }

  getSnapshot(): SessionState {
    return this.state;
  }

  getUserName(): string {
    return this.userName;
  }

  getUserId(): string | null {
    return this.state === 'signed-in' ? this.userId : null;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  publish(nextState: SessionState, userId = this.userId): void {
    this.state = nextState;
    this.userId = userId;
    for (const listener of this.listeners) {
      listener();
    }
  }
}
