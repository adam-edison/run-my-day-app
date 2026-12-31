import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ActivityEvent } from '../../src/activity-log/activity-log';
import type { Task } from '../../src/task/task';
import {
  readHistory,
  readStepDetails,
  toLoggedEvents,
} from '../_fixtures/history-screen/played-history';
import {
  openRunAt,
  playUntil,
  startRoutine,
  toStepTask,
} from '../_fixtures/routine-run/background-run';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T10:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a routine in History that holds the same task twice', () => {
  it('shows Done only in the part of the task that you finished without a skip', async () => {
    const plants: Task = {
      ...toStepTask('Water plants', [
        ['Kitchen', 1],
        ['Balcony', 1],
      ]),
      due: { date: '2026-12-13', time: null, isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    };
    const { actor, runLogApi } = await openRunAt('10:00', { Morning: [plants, plants] });
    await startRoutine(actor, 'Morning');
    await playUntil('10:02');
    actor.send({ type: 'stepSkipped' });
    await playUntil('10:04');
    const done: ActivityEvent = {
      id: 'done',
      occurredAt: '2026-12-16T10:02:00.000Z',
      itemType: 'task',
      itemId: plants.id,
      eventType: 'statusChanged',
      runId: runLogApi.recordRunStart.mock.calls[0]?.[0].runId ?? '',
      changes: { status: { old: 'ready', new: 'done' } },
    };

    const history = {
      events: [...toLoggedEvents(runLogApi), done],
      tasks: [plants],
      pressed: ['Morning', 'Water plants'],
    };

    expect(readHistory(history)).toEqual([
      '10:00 Morning: Complete, 3 min',
      '  Water plants: 2 min',
      '    Kitchen: 1 min',
      '    Balcony: 1 min',
      '  Water plants: 1 min',
    ]);
    expect(readStepDetails(history, 'Balcony').at(-1)).toBe('Status: Done');
    actor.stop();
  });
});
