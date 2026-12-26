import assert from 'node:assert/strict';
import { once } from 'node:events';

import type { ChangeSignal } from '@run-my-day/core/contract';
import { asValue } from 'awilix';
import { expect, onTestFinished, vi } from 'vitest';

import type { AuthenticationClientInterface } from '../../../src/authentication/authentication.domain';
import type { DatabaseClientInterface } from '../../../src/database/database.domain';
import { HeaderAuthenticationClientFake } from '../../_fakes/authentication/header-authentication-client.fake';
import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { DatabaseClientFake } from '../../_fakes/database/database-client.fake';
import { createTaskApiContainer } from '../task/task-api';

export interface TestDevice {
  userId: string;
  clientId: string;
}

interface ListeningServerClients {
  databaseClient?: DatabaseClientInterface;
  authenticationClient?: AuthenticationClientInterface;
}

export async function startListeningServer({
  databaseClient = new DatabaseClientFake(),
  authenticationClient = new HeaderAuthenticationClientFake(),
}: ListeningServerClients = {}): Promise<string> {
  const clock = new ClockClientFake(new Date('2026-12-10T10:00:00.000Z'));
  const appContainer = createTaskApiContainer('', clock);
  appContainer.register({
    authenticationClient: asValue(authenticationClient),
    databaseClient: asValue(databaseClient),
  });
  const server = appContainer.cradle.appRouter.createApp().listen(0);
  onTestFinished(() => {
    server.close();
    server.closeAllConnections();
  });
  await once(server, 'listening');
  const address = server.address();
  assert(typeof address === 'object' && address !== null);
  return `http://localhost:${address.port}`;
}

export function openDevice(origin: string, { userId, clientId }: TestDevice) {
  const headers = {
    'Content-Type': 'application/json',
    'X-CSRF-Token': 'orpc',
    'X-Client-Id': clientId,
    'X-Test-User': userId,
  };

  const connection = new AbortController();
  onTestFinished(() => connection.abort());

  return {
    disconnect(): void {
      connection.abort();
    },
    send(procedure: string, json: object, signal: AbortSignal | null = null): Promise<Response> {
      const body = JSON.stringify({ json });
      return fetch(`${origin}/rpc/${procedure}`, { method: 'POST', headers, body, signal });
    },
    async createTask(title: string): Promise<{ id: string }> {
      const response = await this.send('tasks/create', { title });
      const { json } = await response.json();
      return json as { id: string };
    },
    async watchChanges(): Promise<ChangeSignal[]> {
      const response = await this.send('deviceSync/watchChanges', {}, connection.signal);
      const signals: ChangeSignal[] = [];
      void collectSignals(response, signals).catch(() => undefined);
      await vi.waitFor(() => expect(signals).toEqual([{ type: 'alive' }]));
      return signals;
    },
  };
}

async function collectSignals(response: Response, signals: ChangeSignal[]): Promise<void> {
  assert(response.body !== null);

  for await (const chunk of response.body.pipeThrough(new TextDecoderStream())) {
    const lines = chunk.split('\n').filter(line => line.startsWith('data: '));
    const received = lines.map(line => JSON.parse(line.slice(6)) as { json: ChangeSignal });
    signals.push(...received.map(({ json }) => json));
  }
}
