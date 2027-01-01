import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTestBlock } from '../_fixtures/block/test-block';
import { CalendarDay, toCalendarRead, toEntries } from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { readStepDetails, toEventsOfRuns } from '../_fixtures/history-screen/played-history';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import { startViewRun, toErrand, toLimitedView } from '../_fixtures/routine-run/view-run';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the reason of a stopped step in History', () => {
  it("is that the view's time was up, below the result", async () => {
    const errand = toErrand('Clean the coffee machine', 15);
    const machine = { ...errand, steps: errand.steps.map(step => ({ ...step, title: 'Descale' })) };
    const view = toLimitedView('Errands', { unit: 'minutes', count: 10 });
    const day = await startViewRun([view], { tasks: [machine] });

    await day.playUntil('07:11');

    const events = toEventsOfRuns({ starts: day.starts, ends: day.ends });
    const pressed = ['Morning routine', 'Clean the coffee machine'];
    const details = readStepDetails({ events, tasks: [machine], pressed }, 'Descale');
    expect(details.slice(-2)).toEqual(['Result: Stopped', "Reason: The view's time was up"]);
    day.close();
  });

  it('is that the block ended, below the result', async () => {
    const bag = toStepTask('Pack gym bag', [['Find shoes', 40]]);
    const routine = toRoutine('Morning routine', [bag]);
    const day = new CalendarDay({
      tasks: [bag],
      routines: [routine],
      blocks: [toTestBlock('Morning', { entries: toEntries([routine]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:30'])]),
    });
    await day.openAt('07:00');

    await day.playUntil('07:31');

    const events = toEventsOfRuns({ starts: day.starts, ends: day.ends });
    const pressed = ['Morning', 'Morning routine', 'Pack gym bag'];
    const details = readStepDetails({ events, tasks: [bag], pressed }, 'Find shoes');
    expect(details.slice(-2)).toEqual(['Result: Stopped', 'Reason: The block ended']);
    day.close();
  });
});
