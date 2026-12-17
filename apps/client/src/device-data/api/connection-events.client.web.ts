import type { ConnectionEventsInterface, ConnectionListener } from '../device-data.domain';

export class ConnectionEventsClient implements ConnectionEventsInterface {
  isOnline(): boolean {
    return navigator.onLine;
  }

  subscribe(listener: ConnectionListener): () => void {
    const controller = new AbortController();
    const { signal } = controller;
    window.addEventListener('online', () => listener(true), { signal });
    window.addEventListener('offline', () => listener(false), { signal });
    return () => controller.abort();
  }
}
