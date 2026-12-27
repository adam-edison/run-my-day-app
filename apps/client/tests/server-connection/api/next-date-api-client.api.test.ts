import { json } from 'node:stream/consumers';

import { describe, expect, it, vi } from 'vitest';

import { startHttpServer } from '../../_fixtures/http-server';
import { openTaskApi } from '../../_fixtures/task/task-api';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';

const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('client RPC adapter for moving a task to its next date', () => {
  it('sends the date and the postpone change, and returns the moved task', async () => {
    const task = {
      ...toOneStepTask(id, 'Vitamins', 'ready'),
      due: { date: '2026-12-17', time: null, isOptional: false },
      postponeCount: 1,
    };
    const receive = vi.fn();
    const origin = await startHttpServer(async (request, response) => {
      receive(request.url, await json(request));
      response.setHeader('Content-Type', 'application/json');
      response.end(JSON.stringify({ json: task }));
    });
    const request = {
      id,
      dueDate: '2026-12-17',
      postponeChange: 1 as const,
      changeId: '4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f7a',
    };

    const result = await openTaskApi(origin).moveToNextDate(request, new AbortController().signal);

    expect(result).toEqual({ type: 'moved', task });
    expect(receive.mock.calls).toEqual([['/rpc/tasks/moveToNextDate', { json: request }]]);
  });

  it('reports a date that the repeat does not allow', async () => {
    const origin = await startHttpServer((_request, response) => {
      const data = {
        issues: [{ message: 'The end is before the due date', path: ['due', 'date'] }],
      };
      const error = { defined: false, code: 'BAD_REQUEST', status: 400, message: 'Refused', data };
      response.writeHead(400, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ json: error }));
    });

    const result = await openTaskApi(origin).moveToNextDate(
      { id, dueDate: '2026-12-17' },
      new AbortController().signal
    );

    expect(result).toEqual({ type: 'rejected', rejection: 'repeatDoesNotFit' });
  });
});
