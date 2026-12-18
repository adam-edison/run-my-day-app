import type {
  ConnectionEventsInterface,
  ConnectionListener,
} from '../../../src/connection/connection.domain';

export class ConnectionEventsFake implements ConnectionEventsInterface {
  private online: boolean;
  private readonly listeners = new Set<ConnectionListener>();

  constructor(isOnline = true) {
    this.online = isOnline;
  }

  isOnline(): boolean {
    return this.online;
  }

  subscribe(listener: ConnectionListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  change(isOnline: boolean): void {
    this.online = isOnline;
    for (const listener of this.listeners) {
      listener(isOnline);
    }
  }
}
