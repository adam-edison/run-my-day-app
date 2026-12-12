import type {
  SessionState,
  SessionStateInterface,
} from '../../../src/authentication/authentication.domain';

export class SessionFake implements SessionStateInterface {
  private state: SessionState;
  private readonly listeners = new Set<() => void>();

  private readonly userName: string;

  constructor(initialState: SessionState, userName = 'Ada') {
    this.state = initialState;
    this.userName = userName;
  }

  getSnapshot(): SessionState {
    return this.state;
  }

  getUserName(): string {
    return this.userName;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  publish(nextState: SessionState): void {
    this.state = nextState;
    for (const listener of this.listeners) {
      listener();
    }
  }
}
