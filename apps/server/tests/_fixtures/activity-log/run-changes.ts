import type { signUpAgent } from '../authentication/authentication-app';
import type { ListedEvent } from './run-changes.domain';

type Client = Awaited<ReturnType<typeof signUpAgent>>;

export function sendRpc(client: Client, path: string, json: object) {
  return client.post(`/rpc/${path}`).set('X-CSRF-Token', 'orpc').send({ json });
}

export function toEventRuns(events: ListedEvent[]) {
  return events.map(event => [event.itemType, event.eventType, event.runId]).sort();
}
