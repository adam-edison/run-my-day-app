import type { ConnectionEventsInterface } from '../device-data.domain';

export class ConnectionEventsClient implements ConnectionEventsInterface {
  isOnline(): boolean {
    return true;
  }

  subscribe(): () => void {
    return () => undefined;
  }
}
