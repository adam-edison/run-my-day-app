import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { hasRedo, hasUndo } from '../../src/task-menu/task-menu';
import { KeptTasksFake } from '../_fixtures/task-menu/kept-tasks';
import { startKeptMenu } from '../_fixtures/task-menu/started-menu';
import { toCleanKitchen } from '../_fixtures/task/task-completion';

const payRentId = '9d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c01';
const moment = {
  history: [
    {
      effectiveFrom: '2026-01-01T00:00:00.000Z',
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed' as const,
      timeZone: 'UTC',
      firstDayOfWeek: 'monday' as const,
    },
  ],
  now: '2026-12-16T12:00:00.000Z',
  routines: [],
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('leaving the Tasks page for a plan', () => {
  it('forgets Undo and Redo when the user leaves the page for a plan', async () => {
    const due = { date: '2026-12-16', time: null, isOptional: false };
    const payRent = toCleanKitchen({ id: payRentId, due });
    const taskApi = new KeptTasksFake([payRent], moment);
    const actor = startKeptMenu(taskApi);
    actor.send({ type: 'opened', task: payRent });
    actor.send({ type: 'changeChosen', change: { type: 'save', fields: { due: null } } });
    await vi.advanceTimersByTimeAsync(0);
    expect(hasUndo(actor.getSnapshot())).toBe(true);

    actor.send({ type: 'pageLeft' });

    expect(hasUndo(actor.getSnapshot())).toBe(false);
    expect(hasRedo(actor.getSnapshot())).toBe(false);
    expect(taskApi.readTask(payRentId).due).toBeNull();
  });

  it('keeps Undo off when the user leaves the page while a change is saved or undone', async () => {
    const due = { date: '2026-12-16', time: null, isOptional: false };
    const payRent = toCleanKitchen({ id: payRentId, due });
    const taskApi = new KeptTasksFake([payRent], moment);
    const actor = startKeptMenu(taskApi);
    const change = { type: 'save' as const, fields: { due: null } };

    actor.send({ type: 'opened', task: payRent });
    actor.send({ type: 'changeChosen', change });
    actor.send({ type: 'pageLeft' });
    await vi.advanceTimersByTimeAsync(0);
    expect(hasUndo(actor.getSnapshot())).toBe(false);
    expect(taskApi.readTask(payRentId).due).toBeNull();

    actor.send({ type: 'opened', task: payRent });
    actor.send({ type: 'changeChosen', change });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'undoPressed' });
    actor.send({ type: 'pageLeft' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().status).toBe('active');
    expect(hasRedo(actor.getSnapshot())).toBe(false);
  });
});
