import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ActivityEvent } from '../../src/activity-log/activity-log';
import {
  readHistory,
  readStepDetails,
  toLoggedEvents,
} from '../_fixtures/history-screen/played-history';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { openRunAt, playUntil, startRoutine } from '../_fixtures/routine-run/background-run';
import { openRunsByHand, toTaskOf } from '../_fixtures/routine-run/run-by-hand';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T10:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the details of a step of a run in History', () => {
  it('show the total of two pauses, and the total time added', async () => {
    const task = toTaskOf('Chores', [{ title: 'Dishes', estimateSeconds: 60 }]);
    const { actor, runLogApi, start } = openRunsByHand(task);
    start({ type: 'task', id: task.id });
    await vi.advanceTimersByTimeAsync(10_000);
    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(20_000);
    actor.send({ type: 'resumed' });
    await vi.advanceTimersByTimeAsync(10_000);
    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(5000);
    actor.send({ type: 'resumed' });
    actor.send({ type: 'extended', addedSeconds: 60 });
    actor.send({ type: 'extended', addedSeconds: 300 });
    await vi.advanceTimersByTimeAsync(400_000);

    const history = { events: toLoggedEvents(runLogApi), tasks: [task], pressed: ['Chores'] };

    expect(readStepDetails(history, 'Dishes')).toEqual([
      'Dishes',
      'Step, Today, Wed, Dec 16, 10:00',
      'Task: Chores',
      'Length: 1 min',
      'Time spent: 7 min',
      'Paused: 25 s',
      'Time added: 6 min',
      'Result: Done',
    ]);
    actor.stop();
  });

  it('show only the time that you added, and not the overtime before it', async () => {
    const task = toTaskOf('Chores', [{ title: 'Dishes', estimateSeconds: 300, waitForDone: true }]);
    const { actor, runLogApi, start } = openRunsByHand(task);
    start({ type: 'task', id: task.id });
    await vi.advanceTimersByTimeAsync(420_000);
    actor.send({ type: 'extended', addedSeconds: 60 });
    await vi.advanceTimersByTimeAsync(30_000);
    actor.send({ type: 'doneConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    const history = { events: toLoggedEvents(runLogApi), tasks: [task], pressed: ['Chores'] };

    expect(readStepDetails(history, 'Dishes').slice(3)).toEqual([
      'Length: 5 min',
      'Time spent: 7 min 30 s',
      'Time added: 1 min',
      'Result: Done',
    ]);
    actor.stop();
  });

  it('count one pause when you choose a length during the pause', async () => {
    const task = toTaskOf('Chores', [{ title: 'Dishes', estimateSeconds: 60 }]);
    const { actor, runLogApi, start } = openRunsByHand(task);
    start({ type: 'task', id: task.id });
    await vi.advanceTimersByTimeAsync(10_000);
    actor.send({ type: 'paused', lengthSeconds: 60 });
    await vi.advanceTimersByTimeAsync(20_000);
    actor.send({ type: 'paused', lengthSeconds: 30 });
    await vi.advanceTimersByTimeAsync(80_000);

    const history = { events: toLoggedEvents(runLogApi), tasks: [task], pressed: ['Chores'] };

    expect(readStepDetails(history, 'Dishes')).toContain('Paused: 50 s');
    actor.stop();
  });

  it('count a pause until the stop, and give the result Stopped', async () => {
    const task = toTaskOf('Chores', [{ title: 'Dishes', estimateSeconds: 60 }]);
    const { actor, runLogApi, start } = openRunsByHand(task);
    start({ type: 'task', id: task.id });
    await vi.advanceTimersByTimeAsync(2000);
    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(20_000);
    actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    const history = { events: toLoggedEvents(runLogApi), tasks: [task], pressed: ['Chores'] };

    expect(readStepDetails(history, 'Dishes').slice(2)).toEqual([
      'Task: Chores',
      'Length: 1 min',
      'Time spent: 2 s',
      'Paused: 20 s',
      'Result: Stopped',
    ]);
    actor.stop();
  });

  it('show the routine and the loop, and no time for a skipped loop', async () => {
    const workout = toTaskOf('Workout', [{ title: 'Push-ups', loopCount: 2 }]);
    const { actor, runLogApi } = await openRunAt('10:00', { Morning: [workout] });
    await startRoutine(actor, 'Morning');
    await playUntil('10:01');
    actor.send({ type: 'stepSkipped' });
    await playUntil('10:02');

    const history = {
      events: toLoggedEvents(runLogApi),
      tasks: [workout],
      pressed: ['Morning', 'Workout'],
    };

    expect(readStepDetails(history, 'Loop 2 of 2')).toEqual([
      'Push-ups',
      'Step, Today, Wed, Dec 16, 10:01',
      'Task: Workout',
      'Routine: Morning',
      'Loop: 2 of 2',
      'Length: 1 min',
      'Result: Skipped',
    ]);
    actor.stop();
  });

  it('show Done and the new due date at the last step of a daily task, until you undo it, and add no other row', async () => {
    const plants = toTaskOf('Water plants', [{ title: 'Kitchen' }, { title: 'Balcony' }]);
    const { actor, runLogApi } = await openRunAt('07:08', { Morning: [plants] });
    vi.setSystemTime(new Date('2027-03-03T07:08:00.000Z'));
    await startRoutine(actor, 'Morning');
    await vi.advanceTimersByTimeAsync(3 * 60_000);
    const runEvents = toLoggedEvents(runLogApi);
    const runId = runLogApi.recordRunStart.mock.calls[0]?.[0].runId ?? '';
    const change = {
      occurredAt: '2027-03-03T07:10:00.000Z',
      itemType: 'task' as const,
      itemId: plants.id,
      runId,
    };
    const completion: ActivityEvent[] = [
      {
        ...change,
        id: 'done',
        eventType: 'statusChanged',
        changes: { status: { old: 'ready', new: 'done' } },
      },
      {
        ...change,
        id: 'ready-again',
        eventType: 'statusChanged',
        changes: { status: { old: 'done', new: 'ready' } },
      },
      {
        ...change,
        id: 'due-moved',
        eventType: 'edited',
        changes: {
          due: {
            old: { date: '2027-03-03', time: null, isOptional: false },
            new: { date: '2027-03-04', time: null, isOptional: false },
          },
        },
      },
    ];
    const pressed = ['Morning', 'Water plants'];
    const done = { events: [...runEvents, ...completion], tasks: [plants], pressed };
    const undone = { events: runEvents, tasks: [plants], pressed };

    expect(readHistory(done)).toEqual([
      '07:08 Morning: Complete, 2 min',
      '  Water plants: 2 min',
      '    Kitchen: 1 min',
      '    Balcony: 1 min',
    ]);
    expect(readStepDetails(done, 'Balcony').slice(-3)).toEqual([
      'Result: Done',
      'Status: Done',
      'Due: Mar 4',
    ]);
    expect(readStepDetails(done, 'Kitchen').at(-1)).toBe('Result: Done');
    expect(readStepDetails(undone, 'Balcony').at(-1)).toBe('Result: Done');
    actor.stop();
  });

  it('keep a row of its own for a status change that no run caused', async () => {
    const read = toTask('Read', 60);
    const { actor, runLogApi } = await openRunAt('10:00', {
      Evening: [toRoutine('Quiet time', [read])],
    });
    await startRoutine(actor, 'Evening');
    await playUntil('10:02');
    const byHand: ActivityEvent = {
      id: 'by-hand',
      occurredAt: '2026-12-16T10:02:00.000Z',
      itemType: 'task',
      itemId: read.id,
      eventType: 'statusChanged',
      changes: { status: { old: 'done', new: 'ready' } },
    };

    const rows = readHistory({ events: [...toLoggedEvents(runLogApi), byHand], tasks: [read] });

    expect(rows).toEqual(['10:02 Read: Ready', '10:00 Evening: Complete, 1 min']);
    actor.stop();
  });
});
