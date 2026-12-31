import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ActivityEvent } from '../../src/activity-log/activity-log';
import {
  readHistory,
  readHistoryDays,
  toLoggedEvents,
} from '../_fixtures/history-screen/played-history';
import { toTabataSets } from '../_fixtures/history-screen/tabata-sets';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  openRunAt,
  playUntil,
  startByHand,
  startRoutine,
  toStepTask,
} from '../_fixtures/routine-run/background-run';
import { openRunsByHand, toStepSource } from '../_fixtures/routine-run/run-by-hand';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T10:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the order, the names, and the day of a run in History', () => {
  it('names the run of one step after the step, with its set and round inside', async () => {
    const tabata = toTabataSets();
    const { actor, runLogApi, start } = openRunsByHand(tabata);
    start(toStepSource(tabata, 'Rest'));
    await vi.advanceTimersByTimeAsync(5000);

    const rows = readHistory({
      events: toLoggedEvents(runLogApi),
      tasks: [tabata],
      pressed: ['Rest'],
    });

    expect(rows).toEqual([
      '10:00 Rest: Complete, 5 s',
      '  Set 1 of 3: 5 s',
      '    Round 1 of 2: 5 s',
      '      Rest: 5 s',
    ]);
    actor.stop();
  });

  it('shows a task that ran in the background once before and once after the task between, in the order of the run', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 10, 'background'],
      ['Fold', 5],
    ]);
    const tidy = toStepTask('Tidy', [['Wipe', 20]]);
    const { actor, runLogApi } = await openRunAt('10:00', { Housework: [laundry, tidy] });
    await startRoutine(actor, 'Housework');
    await playUntil('10:26');

    const rows = readHistory({
      events: toLoggedEvents(runLogApi),
      tasks: [laundry, tidy],
      pressed: ['Housework'],
    });

    expect(rows).toEqual([
      '10:00 Housework: Complete, 35 min',
      '  Laundry: 10 min',
      '  Tidy: 20 min',
      '  Laundry: 5 min',
    ]);
    actor.stop();
  });

  it('shows the steps of a background task in the run of another task that played them', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 10, 'background'],
      ['Fold', 5],
    ]);
    const tidy = toStepTask('Tidy', [
      ['Wipe', 20],
      ['Sweep', 5],
    ]);
    const { actor, runLogApi } = await openRunAt('10:00', { Chores: [laundry, tidy] });
    await startByHand(actor, { type: 'task', id: laundry.id });
    await startByHand(actor, { type: 'task', id: tidy.id });
    await playUntil('10:31');

    const rows = readHistory({
      events: toLoggedEvents(runLogApi),
      tasks: [laundry, tidy],
      pressed: ['Tidy', 'Laundry'],
    });

    expect(rows).toContain('10:00 Tidy: Complete, 30 min');
    expect(rows).toContain('  Laundry: 5 min');
    expect(rows).toContain('  Wipe: 20 min');
    expect(rows).toContain('  Sweep: 5 min');
    actor.stop();
  });

  it('keeps the names of the task, the group, and the step from the time of the run', async () => {
    const tabata = toTabataSets();
    const { actor, runLogApi, start } = openRunsByHand(tabata);
    start({ type: 'task', id: tabata.id });
    await vi.advanceTimersByTimeAsync(4000);
    actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(60_000);
    const [work, ...otherSteps] = tabata.steps;
    const renamed: ActivityEvent[] = [
      {
        id: 'task-renamed',
        occurredAt: '2026-12-16T10:01:00.000Z',
        itemType: 'task',
        itemId: tabata.id,
        eventType: 'edited',
        changes: { title: { old: 'Tabata', new: 'Intervals' } },
      },
      {
        id: 'step-renamed',
        occurredAt: '2026-12-16T10:01:00.000Z',
        itemType: 'step',
        itemId: work!.id,
        eventType: 'edited',
        changes: { title: { old: 'Work', new: 'Sprint' } },
      },
    ];
    const task = {
      ...tabata,
      title: 'Intervals',
      groups: tabata.groups.map(group => ({ ...group, name: `New ${group.name}` })),
      steps: [{ ...work!, title: 'Sprint' }, ...otherSteps],
    };

    const rows = readHistory({
      events: [...toLoggedEvents(runLogApi), ...renamed],
      tasks: [task],
      pressed: ['Tabata'],
    });

    expect(rows).toEqual([
      '10:01 Sprint: Edited',
      '10:01 Intervals: Edited',
      '10:00 Tabata: Stopped, 4 s',
      '  Set 1 of 3: 4 s',
      '    Round 1 of 2: 4 s',
      '      Work: Stopped at 4 s',
    ]);
    actor.stop();
  });

  it('is only on the day that it started, when it goes on past the start of the next day', async () => {
    const read = toTask('Read', 60);
    vi.setSystemTime(new Date('2026-12-15T23:59:30.000Z'));
    const { actor, runLogApi, start } = openRunsByHand(read);
    start({ type: 'task', id: read.id });
    await vi.advanceTimersByTimeAsync(60_000);

    vi.setSystemTime(new Date('2026-12-16T12:00:00.000Z'));
    const history = { events: toLoggedEvents(runLogApi), tasks: [read] };

    expect(readHistory(history)).toEqual(['23:59 Read: Complete, 1 min']);
    expect(readHistoryDays(history)).toEqual(['Yesterday, Tue, Dec 15']);
    expect(readHistory({ ...history, range: 'today' })).toEqual([]);
    actor.stop();
  });

  it('keeps the name and the time of a step that you delete after the run', async () => {
    const chores = toStepTask('Chores', [
      ['Sweep', 5],
      ['Mop', 10],
    ]);
    const { actor, runLogApi } = await openRunAt('10:00', { Housework: [chores] });
    await startByHand(actor, { type: 'task', id: chores.id });
    await playUntil('10:16');
    const [sweep, mop] = chores.steps;
    const deleted: ActivityEvent = {
      id: 'mop-deleted',
      occurredAt: '2026-12-16T10:16:00.000Z',
      itemType: 'step',
      itemId: mop!.id,
      eventType: 'deleted',
      changes: {
        title: { old: 'Mop', new: null },
        estimateSeconds: { old: 600, new: null },
        loopCount: { old: 1, new: null },
        waitForDone: { old: false, new: null },
      },
    };

    const rows = readHistory({
      events: [...toLoggedEvents(runLogApi), deleted],
      tasks: [{ ...chores, steps: [sweep!] }],
      pressed: ['Chores'],
    });

    expect(rows).toEqual([
      '10:16 Mop: Deleted',
      '10:00 Chores: Complete, 15 min',
      '  Sweep: 5 min',
      '  Mop: 10 min',
    ]);
    actor.stop();
  });
});
