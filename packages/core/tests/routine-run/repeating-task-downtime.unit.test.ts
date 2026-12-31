import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { applyStepDone } from '../../src/sync/sync';
import { toDoneMoment } from '../../src/task/task';
import { toTask } from '../_fixtures/routine-editor/ready-routine-editor';
import { reopenKeptRun, startKeptRun, toRunStore } from '../_fixtures/routine-run/routine-run';

const SECOND = 1000;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a repeating task whose step ends while the app is closed', () => {
  it('completes the daily task Water plants on Monday at 23:50, so it is due again on Tuesday', async () => {
    vi.setSystemTime(new Date('2026-12-14T23:40:00.000Z'));
    const runStore = toRunStore();
    const plants = {
      ...toTask('Water plants', 10 * 60),
      due: { date: '2026-12-14', time: null, isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
      },
    };
    const { actor } = startKeptRun([plants], runStore);
    await vi.advanceTimersByTimeAsync(SECOND);
    actor.stop();
    vi.setSystemTime(new Date('2026-12-15T08:00:00.000Z'));

    const { actor: reopened, markStepDone } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(SECOND);
    const settings = {
      effectiveFrom: '2026-12-01T00:00:00.000Z',
      dayStartsAt: '00:00',
      timeZoneMode: 'fixed' as const,
      timeZone: 'Etc/UTC',
      firstDayOfWeek: 'monday' as const,
    };
    const saved = markStepDone.mock.calls.map(([request]) => {
      const now = toDoneMoment(request, '2026-12-15T08:00:01.000Z');
      return applyStepDone(plants, request, { history: [settings], routines: [], now });
    });

    expect(saved).toMatchObject([
      {
        task: {
          status: 'ready',
          lastCompletedAt: '2026-12-14T23:50:00.000Z',
          due: { date: '2026-12-15' },
        },
      },
    ]);
    reopened.stop();
  });
});
