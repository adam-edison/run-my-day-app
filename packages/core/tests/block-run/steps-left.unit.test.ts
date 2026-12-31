import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toStepsLeft } from '../../src/routine-run/routine-run';
import { toTestBlock } from '../_fixtures/block/test-block';
import { toSteppedTask } from '../_fixtures/block-run/block-play';
import {
  CalendarDay,
  toCalendarRead,
  toEntries,
  toViewOf,
} from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine, toTask } from '../_fixtures/routine-editor/ready-routine-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the steps that are left in a run', () => {
  it('lists them below "Home" and "Evening routine", from the step that does not fit', async () => {
    const mirror = toTask('Wipe mirror', 300);
    const plants = toTask('Water plants', 900);
    const dishes = toSteppedTask('Dishes', [600, 120]);
    const evening = toRoutine('Evening routine', [dishes]);
    const home = toViewOf('Home', ['Wipe', 'Water']);
    const day = new CalendarDay({
      tasks: [mirror, plants, dishes],
      routines: [evening],
      taskViews: [home],
      blocks: [toTestBlock('Morning', { entries: toEntries([home, evening]) })],
      calendarRead: toCalendarRead([toTimedEvent('event', 'Morning', ['07:00', '07:15'])]),
    });
    await day.openAt('07:00');
    await day.playUntil('07:05');

    const left = toStepsLeft(day.state).map(({ name, steps }) => ({
      name,
      steps: steps.map(step => [step.taskTitle, step.stepTitle, step.neededSeconds]),
    }));

    expect(day.now).toBe('Morning: Water plants, notFitting');
    expect(left).toEqual([
      { name: 'Home', steps: [['Water plants', 'Do it', 900]] },
      {
        name: 'Evening routine',
        steps: [
          ['Dishes', 'Step 1', 600],
          ['Dishes', 'Step 2', 120],
        ],
      },
    ]);
    day.close();
  });

  it('counts the loops of one step as one line, with the time of all of them', () => {
    const step = {
      entryKey: 'laundry',
      routines: [],
      taskId: 'laundry',
      taskTitle: 'Laundry',
      completionCount: 0,
      stepId: 'fold',
      stepTitle: 'Fold',
      estimateSeconds: 60,
      waitForDone: false,
      loopNumber: 1,
      loopCount: 3,
      group: null,
    };
    const steps = [step, { ...step, loopNumber: 2 }, { ...step, loopNumber: 3 }];

    const left = toStepsLeft({ name: 'Laundry', steps, currentIndex: 1 });

    expect(left).toMatchObject([
      { name: 'Laundry', steps: [{ stepTitle: 'Fold', loopCount: 2, neededSeconds: 120 }] },
    ]);
  });
});
