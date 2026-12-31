import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ActivityEvent } from '../../src/activity-log/activity-log';
import {
  readHistory,
  readStepDetails,
  toLoggedEvents,
} from '../_fixtures/history-screen/played-history';
import { openRunAt, playUntil, startRoutine } from '../_fixtures/routine-run/background-run';
import { toTaskOf } from '../_fixtures/routine-run/run-by-hand';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T10:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('an extra completion in a run in History', () => {
  it('shows "Extra completion" and the same due date in the details of the last step, and adds no other row', async () => {
    const meditate = {
      ...toTaskOf('Meditate', [{ title: 'Sit' }, { title: 'Bow' }]),
      extraCompletions: true,
    };
    const { actor, runLogApi } = await openRunAt('10:00', { Evening: [meditate] });
    await startRoutine(actor, 'Evening');
    await playUntil('10:03');
    const extraCompletion: ActivityEvent = {
      id: 'extra',
      occurredAt: '2026-12-16T10:02:00.000Z',
      itemType: 'task',
      itemId: meditate.id,
      runId: runLogApi.recordRunStart.mock.calls[0]?.[0].runId ?? '',
      eventType: 'extraCompletion',
      changes: { due: { date: '2026-12-24', time: null, isOptional: false } },
    };
    const history = {
      events: [...toLoggedEvents(runLogApi), extraCompletion],
      tasks: [meditate],
      pressed: ['Evening', 'Meditate'],
    };

    expect(readHistory(history)).toEqual([
      '10:00 Evening: Complete, 2 min',
      '  Meditate: 2 min',
      '    Sit: 1 min',
      '    Bow: 1 min',
    ]);
    expect(readStepDetails(history, 'Bow').slice(-3)).toEqual([
      'Result: Done',
      'Status: Extra completion',
      'Due: Dec 24',
    ]);
    expect(readStepDetails(history, 'Sit').at(-1)).toBe('Result: Done');
    actor.stop();
  });
});
