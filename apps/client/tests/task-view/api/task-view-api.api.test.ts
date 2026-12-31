import { describe, expect, it, vi } from 'vitest';

import { startTaskViewApi } from '../../_fixtures/task-view/task-view-api';

const id = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';
const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const filter = { type: 'group' as const, match: 'all' as const, conditions: [] };
const sorts = [{ property: 'due' as const, direction: 'ascending' as const }];
const createdAt = '2026-12-10T10:00:00.000Z';
const limit = { unit: 'tasks' as const, count: 3 };
const taskView = {
  id,
  createdAt,
  name: 'Replies',
  filter,
  sorts: [],
  manualOrder: [taskId],
  limit,
};

describe('task view RPC adapter', () => {
  it('lists the task views with the CSRF header', async () => {
    const receive = vi.fn();
    const taskViewApi = await startTaskViewApi(200, [taskView], receive);
    const { signal } = new AbortController();

    await expect(taskViewApi.listTaskViews(signal)).resolves.toEqual([taskView]);
    expect(receive.mock.calls).toEqual([['/rpc/taskViews/list', 'orpc', { json: {} }]]);
  });

  it('sends a new view and each change of a view to its own endpoint, with the CSRF header', async () => {
    const receive = vi.fn();
    const taskViewApi = await startTaskViewApi(200, taskView, receive);
    const { signal } = new AbortController();
    const create = { name: 'Replies', filter, sorts, manualOrder: [], limit, operationId: id };
    const update = { id, filter, sorts, limit };
    const rename = { id, name: 'Books' };
    const order = { id, taskIds: [taskId] };

    await expect(taskViewApi.createTaskView(create, signal)).resolves.toEqual({ type: 'saved' });
    await expect(taskViewApi.updateTaskView(update, signal)).resolves.toEqual({ type: 'saved' });
    await expect(taskViewApi.renameTaskView(rename, signal)).resolves.toEqual({ type: 'saved' });
    await expect(taskViewApi.saveManualOrder(order, signal)).resolves.toEqual({ type: 'saved' });
    await expect(taskViewApi.addToManualOrder(order, signal)).resolves.toEqual({ type: 'saved' });
    expect(receive.mock.calls).toEqual([
      ['/rpc/taskViews/create', 'orpc', { json: create }],
      ['/rpc/taskViews/update', 'orpc', { json: update }],
      ['/rpc/taskViews/rename', 'orpc', { json: rename }],
      ['/rpc/taskViews/saveManualOrder', 'orpc', { json: order }],
      ['/rpc/taskViews/addToManualOrder', 'orpc', { json: order }],
    ]);
  });

  it('deletes a task view through its endpoint, with the CSRF header', async () => {
    const receive = vi.fn();
    const taskViewApi = await startTaskViewApi(200, {}, receive);
    const { signal } = new AbortController();

    const result = await taskViewApi.deleteTaskView({ id }, signal);

    expect(result).toEqual({ type: 'saved' });
    expect(receive.mock.calls).toEqual([['/rpc/taskViews/delete', 'orpc', { json: { id } }]]);
  });

  it.each([
    { status: 404, code: 'NOT_FOUND', rejection: 'notFound' },
    { status: 403, code: 'FORBIDDEN', rejection: 'forbidden' },
    { status: 401, code: 'UNAUTHORIZED', rejection: 'unauthorized' },
    { status: 422, code: 'UNPROCESSABLE_CONTENT', rejection: 'invalid' },
  ])('reports an order answered with $code as $rejection', async ({ status, code, rejection }) => {
    const error = { defined: false, code, status, message: code };
    const taskViewApi = await startTaskViewApi(status, error, vi.fn());
    const { signal } = new AbortController();
    const order = { id, taskIds: [taskId] };

    const result = await taskViewApi.saveManualOrder(order, signal);

    expect(result).toEqual({ type: 'rejected', rejection });
  });
});
