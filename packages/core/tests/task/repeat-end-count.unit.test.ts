import { describe, expect, it } from 'vitest';

import type { DayAndTimeHistory } from '../../src/day-and-time/day-and-time.domain';
import { keepCompletions } from '../../src/task/repeat-completions.helpers';
import { repeatEndsSchema } from '../../src/task/repeat.domain';
import { toRepeatText } from '../../src/task/repeat-text.helpers';
import { restartRecurringTask } from '../../src/task/task-progress.helpers';
import { startDueDialog } from '../_fixtures/due-dialog/started-due-dialog';

describe('a repeat that ends after a number of times', () => {
  it('shows 0 done, then keeps 3 times and counts 1 done when "Antibiotics" is completed on Dec 16', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        timeZoneMode: 'fixed',
        dayStartsAt: '04:00',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-01T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Antibiotics',
      status: 'done' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2026-12-16', time: null, isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'afterCount' as const, count: 3, completedCount: 0 },
      },
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take a pill',
          estimateSeconds: 60,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 60,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };

    const restarted = restartRecurringTask(task, { history, now: '2026-12-16T15:00:00.000Z' });

    expect(toRepeatText(task.repeat)).toBe('daily, 3 times · 0 done, 3 left');
    expect(restarted.due).toEqual({ date: '2026-12-17', time: null, isOptional: false });
    expect(restarted.repeat && toRepeatText(restarted.repeat)).toBe(
      'daily, 3 times · 1 done, 2 left'
    );
  });

  it('keeps the 1 completion when the number changes from 3 to 10', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'afterCount' as const, count: 3, completedCount: 1 },
    };
    const due = { date: '2026-12-17', time: '', isOptional: false };

    actor.send({ type: 'opened', due, repeat, today: '2026-12-17' });
    actor.send({ type: 'endsChosen', choice: 'afterCount', today: '2026-12-17' });
    actor.send({ type: 'endCountChanged', count: '10' });
    actor.send({ type: 'endCountSet' });
    actor.send({ type: 'setPressed', repeat, today: '2026-12-17', firstDayOfWeek: 'monday' });
    const [, savedRepeat] = effects.setDue.mock.lastCall ?? [];

    expect(savedRepeat).toEqual({
      ...repeat,
      ends: { type: 'afterCount', count: 10, completedCount: 1 },
    });
    expect(toRepeatText(savedRepeat)).toBe('daily, 10 times · 1 done, 9 left');
  });

  it('refuses a number of 1 when 1 completion is already done', () => {
    const { actor } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'afterCount' as const, count: 3, completedCount: 1 },
    };
    const due = { date: '2026-12-17', time: '', isOptional: false };

    actor.send({ type: 'opened', due, repeat, today: '2026-12-17' });
    actor.send({ type: 'endsChosen', choice: 'afterCount', today: '2026-12-17' });
    actor.send({ type: 'endCountChanged', count: '1' });
    actor.send({ type: 'endCountSet' });

    expect(actor.getSnapshot().value).toEqual({ open: 'endCount' });
    expect(actor.getSnapshot().context.countError).toBe(
      'Choose more than 1 time, because this task has been done 1 time.'
    );
  });

  it('keeps 1 completion of 10 when the pattern changes from daily to weekly', () => {
    const { actor, effects } = startDueDialog();
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'afterCount' as const, count: 10, completedCount: 1 },
    };
    const due = { date: '2026-12-17', time: '', isOptional: false };

    actor.send({ type: 'opened', due, repeat, today: '2026-12-17' });
    actor.send({ type: 'presetChosen', preset: 'weekly' });
    actor.send({ type: 'setPressed', repeat, today: '2026-12-17', firstDayOfWeek: 'monday' });
    const [, savedRepeat] = effects.setDue.mock.lastCall ?? [];

    expect(toRepeatText(savedRepeat)).toBe('weekly on Thursday, 10 times · 1 done, 9 left');
  });

  it('gives only the range message for 0 times when nothing is done yet', () => {
    const parsed = repeatEndsSchema.safeParse({ type: 'afterCount', count: 0, completedCount: 0 });

    expect(parsed.error?.issues.map(issue => issue.message)).toEqual([
      'Enter a number of times from 1 to 999.',
    ]);
  });

  it('starts at 0 done when the end changes to Endless and then back to 10 times', () => {
    const rule = { frequency: 'daily' as const, interval: 1, skipWeekends: false };
    const counted = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule,
      ends: { type: 'afterCount' as const, count: 10, completedCount: 1 },
    };
    const endless = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule,
      ends: { type: 'never' as const },
    };

    const savedEndless = keepCompletions(counted, endless);
    const countedAgain = keepCompletions(savedEndless, counted);

    expect(countedAgain && toRepeatText(countedAgain)).toBe('daily, 10 times · 0 done, 10 left');
  });
});
