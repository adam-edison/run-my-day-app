import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { hasRedo, hasUndo } from '../../src/task-menu/task-menu';
import { KeptTasksFake } from '../_fixtures/task-menu/kept-tasks';
import { startKeptMenu } from '../_fixtures/task-menu/started-menu';
import { toCleanKitchen } from '../_fixtures/task/task-completion';

const payRentId = '9d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c01';
const fixSinkId = '9d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c02';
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

describe('Undo and Redo of the changes to held tasks', () => {
  it('reverses the changes of two tasks from the latest to the first, makes the last undone one again, and forgets Redo after a new change', async () => {
    const due = { date: '2026-12-16', time: null, isOptional: false };
    const payRent = toCleanKitchen({ id: payRentId, title: 'Pay rent', due });
    const fixSink = toCleanKitchen({ id: fixSinkId, title: 'Fix sink', due });
    const taskApi = new KeptTasksFake([payRent, fixSink], moment);
    const actor = startKeptMenu(taskApi);

    actor.send({ type: 'opened', task: payRent });
    actor.send({
      type: 'changeChosen',
      change: { type: 'save', fields: { due: { ...due, date: '2026-12-17' } } },
    });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'opened', task: fixSink });
    actor.send({ type: 'changeChosen', change: { type: 'save', fields: { status: 'archived' } } });
    await vi.advanceTimersByTimeAsync(3_600_000);
    expect(taskApi.readTask(payRentId)).toMatchObject({
      due: { date: '2026-12-17' },
      postponeCount: 1,
    });
    expect(taskApi.readTask(fixSinkId).status).toBe('archived');

    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);
    expect(taskApi.readTask(fixSinkId).status).toBe('ready');
    expect(taskApi.readTask(payRentId).due?.date).toBe('2026-12-17');

    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);
    expect(taskApi.readTask(payRentId)).toMatchObject({ due, postponeCount: 0 });
    expect(hasUndo(actor.getSnapshot())).toBe(false);

    actor.send({ type: 'redoPressed' });
    await vi.advanceTimersByTimeAsync(0);
    expect(taskApi.readTask(payRentId)).toMatchObject({
      due: { date: '2026-12-17' },
      postponeCount: 1,
    });
    expect(hasRedo(actor.getSnapshot())).toBe(true);

    actor.send({ type: 'opened', task: fixSink });
    actor.send({
      type: 'changeChosen',
      change: { type: 'save', fields: { due: { ...due, date: '2026-12-18' } } },
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(taskApi.readTask(fixSinkId).due?.date).toBe('2026-12-18');
    expect(hasRedo(actor.getSnapshot())).toBe(false);
  });

  it('undoes a change that was made again, after the date changed in between', async () => {
    const due = { date: '2026-12-16', time: null, isOptional: false };
    const payRent = toCleanKitchen({ id: payRentId, due });
    const taskApi = new KeptTasksFake([payRent], moment);
    const actor = startKeptMenu(taskApi);

    actor.send({ type: 'opened', task: payRent });
    actor.send({
      type: 'changeChosen',
      change: { type: 'save', fields: { due: { ...due, date: '2026-12-17' } } },
    });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);
    taskApi.tasks.set(payRentId, { ...payRent, due: { ...due, date: '2026-12-20' } });
    actor.send({ type: 'redoPressed' });
    await vi.advanceTimersByTimeAsync(0);
    expect(taskApi.readTask(payRentId).due?.date).toBe('2026-12-17');
    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(taskApi.readTask(payRentId).due?.date).toBe('2026-12-20');
  });

  it('brings a Started task and its done step back, and makes "Next date" again', async () => {
    const task = toCleanKitchen({
      id: payRentId,
      status: 'started',
      due: { date: '2026-12-16', time: null, isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    });
    const [dishes, ...others] = task.steps;
    const started = {
      ...task,
      steps: [{ ...dishes!, status: 'done' as const, timeSpentSeconds: 60 }, ...others],
    };
    const taskApi = new KeptTasksFake([started], moment);
    const actor = startKeptMenu(taskApi);

    actor.send({ type: 'opened', task: started });
    actor.send({ type: 'changeChosen', change: { type: 'nextDate' } });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);
    expect(taskApi.readTask(payRentId)).toMatchObject({
      status: 'started',
      due: { date: '2026-12-16' },
      steps: [{ status: 'done', timeSpentSeconds: 60 }, { status: 'ready' }],
    });
    actor.send({ type: 'redoPressed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(taskApi.readTask(payRentId)).toMatchObject({
      status: 'ready',
      due: { date: '2026-12-17' },
      steps: [{ status: 'ready' }, { status: 'ready' }],
    });
  });

  it('says that a change cannot be undone after the task was restored elsewhere, and then undoes the change before it', async () => {
    const due = { date: '2026-12-16', time: null, isOptional: false };
    const payRent = toCleanKitchen({ id: payRentId, due });
    const fixSink = toCleanKitchen({ id: fixSinkId, due });
    const taskApi = new KeptTasksFake([payRent, fixSink], moment);
    const actor = startKeptMenu(taskApi);

    actor.send({ type: 'opened', task: payRent });
    actor.send({ type: 'changeChosen', change: { type: 'save', fields: { due: null } } });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'opened', task: fixSink });
    actor.send({ type: 'changeChosen', change: { type: 'save', fields: { status: 'archived' } } });
    await vi.advanceTimersByTimeAsync(0);
    taskApi.tasks.set(fixSinkId, fixSink);
    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);
    expect(actor.getSnapshot().context.notice).toEqual({
      type: 'refused',
      rejection: 'undoOutdated',
    });
    expect(hasRedo(actor.getSnapshot())).toBe(false);
    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(taskApi.readTask(payRentId).due).toEqual(due);
  });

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

  it('keeps a change that failed to undo, so that Undo can try again', async () => {
    const due = { date: '2026-12-16', time: null, isOptional: false };
    const payRent = toCleanKitchen({ id: payRentId, due });
    const taskApi = new KeptTasksFake([payRent], moment);
    const undo = vi.spyOn(taskApi, 'undoCompletion');
    undo.mockRejectedValueOnce(new Error('The device copy is closed'));
    const actor = startKeptMenu(taskApi);

    actor.send({ type: 'opened', task: payRent });
    actor.send({ type: 'changeChosen', change: { type: 'save', fields: { due: null } } });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);
    expect(actor.getSnapshot().context.notice).toEqual({ type: 'failed' });
    expect(taskApi.readTask(payRentId).due).toBeNull();
    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(taskApi.readTask(payRentId).due).toEqual(due);
  });
});
