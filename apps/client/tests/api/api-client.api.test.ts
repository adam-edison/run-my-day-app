import { EventEmitter, once } from 'node:events';

import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { ServerConnectionClient } from '../../src/api/server-connection.client';
import { HealthApiClient } from '../../src/health/health-api.client';
import { TaskApiClient } from '../../src/task/task-api.client';
import { startHttpServer } from '../_fixtures/http-server';

describe('client RPC adapters', () => {
  it('creates and lists tasks through the RPC endpoint with the CSRF header', async () => {
    const task = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const receive = vi.fn();
    const origin = await startHttpServer((request, response) => {
      const chunks: Buffer[] = [];
      request.on('data', (chunk: Buffer) => chunks.push(chunk));
      request.on('end', () => {
        receive(request.url, request.headers['x-csrf-token'], Buffer.concat(chunks).toString());
        response.setHeader('Content-Type', 'application/json');
        response.end(JSON.stringify({ json: request.url?.endsWith('/list') ? [task] : task }));
      });
    });
    const taskApi = new TaskApiClient({
      serverConnection: new ServerConnectionClient({ serverOrigin: origin }),
    });
    const { signal } = new AbortController();

    await expect(taskApi.createTask({ title: 'Pay rent' }, signal)).resolves.toEqual(task);
    await expect(taskApi.listTasks(signal)).resolves.toEqual([task]);
    expect(receive.mock.calls).toEqual([
      ['/rpc/tasks/create', 'orpc', '{"json":{"title":"Pay rent"}}'],
      ['/rpc/tasks/list', 'orpc', '{"json":{}}'],
    ]);
  });

  it('cancels a pending task list request when the caller aborts', async () => {
    const events = new EventEmitter();
    const origin = await startHttpServer(() => events.emit('request'));
    const taskApi = new TaskApiClient({
      serverConnection: new ServerConnectionClient({ serverOrigin: origin }),
    });
    const controller = new AbortController();

    const received = once(events, 'request');
    const request = taskApi.listTasks(controller.signal);
    await received;
    controller.abort();

    await expect(request).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('requests a ten-second deadline and rejects when it expires', async () => {
    const origin = await startHttpServer(() => {});
    const healthApi = new HealthApiClient({
      serverConnection: new ServerConnectionClient({ serverOrigin: origin }),
    });
    const platformTimeout = AbortSignal.timeout.bind(AbortSignal);
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => platformTimeout(25));
    onTestFinished(() => timeout.mockRestore());

    await expect(healthApi.checkHealth(new AbortController().signal)).rejects.toMatchObject({
      name: 'TimeoutError',
    });
    expect(timeout).toHaveBeenCalledExactlyOnceWith(10_000);
  });
});
