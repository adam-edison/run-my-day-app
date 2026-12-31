import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { readHistory, toLoggedEvents } from '../_fixtures/history-screen/played-history';
import { toTabataSets } from '../_fixtures/history-screen/tabata-sets';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  openRunAt,
  playUntil,
  startRoutine,
  toStepTask,
} from '../_fixtures/routine-run/background-run';
import { openRunsByHand, toTaskOf } from '../_fixtures/routine-run/run-by-hand';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T10:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a run in History', () => {
  it('is one closed row, which opens to every set, round, and step of Tabata up to the stop at 2 s', async () => {
    const tabata = toTabataSets();
    const { actor, runLogApi, start } = openRunsByHand(tabata);
    start({ type: 'task', id: tabata.id });
    await vi.advanceTimersByTimeAsync(33_000);
    actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const events = toLoggedEvents(runLogApi);

    const closed = readHistory({ events, tasks: [tabata] });
    const open = readHistory({ events, tasks: [tabata], pressed: ['Tabata'] });

    expect(closed).toEqual(['10:00 Tabata: Stopped, 33 s']);
    expect(open).toEqual([
      '10:00 Tabata: Stopped, 33 s',
      '  Set 1 of 3: 21 s',
      '    Round 1 of 2: 10 s',
      '      Work: 5 s',
      '      Rest: 5 s',
      '    Round 2 of 2: 10 s',
      '      Work: 5 s',
      '      Rest: 5 s',
      '    Set break: 1 s',
      '  Set 2 of 3: 12 s',
      '    Round 1 of 2: 10 s',
      '      Work: 5 s',
      '      Rest: 5 s',
      '    Round 2 of 2: 2 s',
      '      Work: Stopped at 2 s',
    ]);
    actor.stop();
  });

  it('keeps the other rounds open when you close one, and closes and opens again with the same rows', async () => {
    const tabata = {
      ...toTabataSets(),
      groups: [{ id: 'round', name: 'Round', loopCount: 2, position: 0 }],
    };
    const steps = tabata.steps.filter(({ groupId }) => groupId === 'round');
    const task = { ...tabata, steps };
    const { actor, runLogApi, start } = openRunsByHand(task);
    start({ type: 'task', id: task.id });
    await vi.advanceTimersByTimeAsync(20_000);
    const events = toLoggedEvents(runLogApi);
    const oneClosed = ['Tabata', 'Round 1 of 2'];

    const rows = readHistory({ events, tasks: [task], pressed: oneClosed });
    const reopened = readHistory({
      events,
      tasks: [task],
      pressed: [...oneClosed, 'Tabata'],
    });

    expect(rows).toEqual([
      '10:00 Tabata: Complete, 20 s',
      '  Round 1 of 2: 10 s',
      '  Round 2 of 2: 10 s',
      '    Work: 5 s',
      '    Rest: 5 s',
    ]);
    expect(reopened).toEqual(['10:00 Tabata: Complete, 20 s']);
    actor.stop();
  });

  it('opens to closed tasks and inner routines, and each task opens to its steps, also to one step of the same name', async () => {
    const cleaning = toRoutine('Cleaning', [toStepTask('Counters', [['Wipe', 5]])]);
    const read = toStepTask('Read', [['Read', 10]]);
    const { actor, runLogApi } = await openRunAt('10:00', { Evening: [read, cleaning] });
    await startRoutine(actor, 'Evening');
    await playUntil('10:16');
    const history = {
      events: toLoggedEvents(runLogApi),
      tasks: [read, ...cleaning.entries.flatMap(entry => ('task' in entry ? [entry.task] : []))],
    };

    const opened = readHistory({ ...history, pressed: ['Evening'] });
    const allOpen = readHistory({
      ...history,
      pressed: ['Evening', 'Cleaning', 'Counters', 'Read'],
    });

    expect(opened).toEqual([
      '10:00 Evening: Complete, 15 min',
      '  Read: 10 min',
      '  Cleaning: 5 min',
    ]);
    expect(allOpen).toEqual([
      '10:00 Evening: Complete, 15 min',
      '  Read: 10 min',
      '    Read: 10 min',
      '  Cleaning: 5 min',
      '    Counters: 5 min',
      '      Wipe: 5 min',
    ]);
    actor.stop();
  });

  it('opens a step with 3 loops to its loops, and says Skipped only at the skipped loop', async () => {
    const pushUps = toTaskOf('Workout', [
      { title: 'Push-ups', estimateSeconds: 60, loopCount: 3 },
      { title: 'Stretch', estimateSeconds: 30 },
    ]);
    const { actor, runLogApi, start } = openRunsByHand(pushUps);
    start({ type: 'task', id: pushUps.id });
    await vi.advanceTimersByTimeAsync(70_000);
    actor.send({ type: 'stepSkipped' });
    await vi.advanceTimersByTimeAsync(90_000);

    const rows = readHistory({
      events: toLoggedEvents(runLogApi),
      tasks: [pushUps],
      pressed: ['Workout'],
    });

    expect(rows).toEqual([
      '10:00 Workout: Complete, 2 min 30 s',
      '  Push-ups: 2 min',
      '    Loop 1 of 3: 1 min',
      '    Loop 2 of 3: Skipped',
      '    Loop 3 of 3: 1 min',
      '  Stretch: 30 s',
    ]);
    actor.stop();
  });

  it('shows only the name of a group with 1 loop', async () => {
    const warmUp = { id: 'warm-up', name: 'Warm-up', loopCount: 1, position: 0 };
    const workout = toTaskOf('Workout', [{ title: 'Jog', groupId: 'warm-up' }], {
      groups: [warmUp],
    });
    const { actor, runLogApi, start } = openRunsByHand(workout);
    start({ type: 'task', id: workout.id });
    await vi.advanceTimersByTimeAsync(60_000);

    const rows = readHistory({
      events: toLoggedEvents(runLogApi),
      tasks: [workout],
      pressed: ['Workout'],
    });

    expect(rows).toEqual(['10:00 Workout: Complete, 1 min', '  Warm-up: 1 min', '    Jog: 1 min']);
    actor.stop();
  });
});
