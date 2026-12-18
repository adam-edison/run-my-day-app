import type { ConnectionEventsInterface } from '../connection.domain';

export class ConnectionEventsClient implements ConnectionEventsInterface {
  isOnline(): boolean {
    return true;
  }

  subscribe(): () => void {
    return () => undefined;
  }
}
