import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { CalendarDay, toCalendarRead, toEntries } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import { startViewRun, toErrand, toLimitedView } from '../_fixtures/routine-run/view-run';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the step run of "Clean the coffee machine", estimate 15 min', () => {
  it("holds 10 min and the view's time as the reason when its view has 10 min", async () => {
    const machine = toErrand('Clean the coffee machine', 15);
    const view = toLimitedView('Errands', { unit: 'minutes', count: 10 });
    const day = await startViewRun([view], { tasks: [machine] });

    await day.playUntil('07:11');

    const stepRuns = day.ends.flatMap(end => end.stepRuns);
    expect(stepRuns).toMatchObject([
      { realSeconds: 600, outcome: 'interrupted', stopReason: 'viewTimeUp' },
    ]);
    day.close();
  });

  it('holds 2 min and the end of the block as the reason when its block ends after 2 min', async () => {
    const machine = toErrand('Clean the coffee machine', 15);
    const routine = toRoutine('Morning routine', [machine]);
    const day = new CalendarDay({
      tasks: [machine],
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['08:00', '08:02'])]),
    });
    await day.openAt('08:00');

    await day.playUntil('08:03');

    const stepRuns = day.ends.flatMap(end => end.stepRuns);
    expect(stepRuns).toMatchObject([
      { realSeconds: 120, outcome: 'interrupted', stopReason: 'blockEnded' },
    ]);
    day.close();
  });

  it('holds 1 min and no reason when you stop the run after 1 min', async () => {
    const machine = toErrand('Clean the coffee machine', 15);
    const day = await startViewRun([machine], { tasks: [machine] });
    await day.playUntil('07:01');

    await day.send({ type: 'stopConfirmed' });

    const stepRuns = day.ends.flatMap(end => end.stepRuns);
    expect(stepRuns).toMatchObject([{ realSeconds: 60, outcome: 'interrupted' }]);
    expect(stepRuns[0]).not.toHaveProperty('stopReason');
    day.close();
  });
});
