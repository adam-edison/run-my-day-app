import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRunnableTexts } from '../../src/announcement/announcement';
import { toTaskWithSteps } from '../_fixtures/announcement/announced-run';
import { toSavedRoutine, toTextsByTask } from '../_fixtures/announcement/runnable-items';
import { listSpeechTexts } from '../_fixtures/announcement/speech-order';
import { toTestBlock } from '../_fixtures/block/test-block';
import {
  CalendarDay,
  toCalendarRead,
  toEntries,
  toViewOf,
} from '../_fixtures/block-run/calendar-day';
import { toTimedEvent } from '../_fixtures/block-run/timed-events';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the announcements that you need first', () => {
  it('takes the current run, the paused run, the blocks by their start, and then the rest', async () => {
    const squats = toTaskWithSteps('Squats', [{ title: 'Squats', estimateSeconds: 600 }]);
    const dishes = toTaskWithSteps('Dishes', [{ title: 'Dishes', estimateSeconds: 600 }]);
    const report = toTaskWithSteps('Report', [{ title: 'Report', estimateSeconds: 600 }]);
    const stretch = toTaskWithSteps('Stretch', [{ title: 'Stretch', estimateSeconds: 600 }]);
    const rent = toTaskWithSteps('Rent', [{ title: 'Rent', estimateSeconds: 600 }]);
    const training = toRoutine('Training', [squats]);
    const kitchen = toRoutine('Kitchen', [dishes]);
    const evening = toRoutine('Evening', [stretch]);
    const work = toViewOf('Work view', ['Report']);
    const day = new CalendarDay({
      tasks: [rent, stretch, report, dishes, squats],
      routines: [evening, training, kitchen],
      taskViews: [work],
      blocks: [
        toTestBlock('Work', { entries: toEntries([work]) }),
        toTestBlock('Bedtime', { entries: toEntries([evening]) }),
      ],
      calendarRead: toCalendarRead([
        toTimedEvent('late', 'Bedtime', ['21:00', '22:00']),
        toTimedEvent('early', 'Work', ['09:00', '10:00']),
      ]),
    });
    await day.openAt('07:00');
    await day.startRoutine(training.id);
    await day.startRoutine(kitchen.id);
    const runnableTexts = toRunnableTexts({
      routines: [toSavedRoutine('Training', [squats])],
      textsByTask: toTextsByTask([rent]),
    });

    const texts = listSpeechTexts(day, runnableTexts);

    expect(texts).toEqual([
      'Kitchen',
      'Dishes',
      'Kitchen complete',
      'Training',
      'Squats',
      'Training complete',
      'Work',
      'Report',
      'Work ends in 5 minutes',
      'Work ended',
      'Bedtime',
      'Evening',
      'Stretch',
      'Evening complete',
      'Bedtime ends in 5 minutes',
      'Bedtime ended',
      'Rent',
      'Resuming Rent',
    ]);
    day.close();
  });

  it('takes only the steps that fit in the time of a block before the next block', async () => {
    const titles = ['Dishes', 'Laundry', 'Vacuum', 'Windows', 'Trash'];
    const chores = titles.map(title => toTaskWithSteps(title, [{ title, estimateSeconds: 600 }]));
    const read = toTaskWithSteps('Read', [{ title: 'Read', estimateSeconds: 600 }]);
    const home = toViewOf('Home view', titles);
    const study = toViewOf('Study view', ['Read']);
    const day = new CalendarDay({
      tasks: [...chores, read],
      taskViews: [home, study],
      blocks: [
        toTestBlock('Chores', { entries: toEntries([home]) }),
        toTestBlock('Study', { entries: toEntries([study]) }),
      ],
      calendarRead: toCalendarRead([
        toTimedEvent('chores', 'Chores', ['09:00', '09:30']),
        toTimedEvent('study', 'Study', ['14:00', '14:30']),
      ]),
    });
    await day.openAt('07:00');

    const texts = listSpeechTexts(day, ['Windows', 'Trash']);

    expect(texts).toEqual([
      'Chores',
      'Chores is overbooked by 20 minutes',
      'Dishes',
      'Laundry',
      'Vacuum',
      'Chores ends in 5 minutes',
      'Chores ended',
      'Study',
      'Read',
      'Study ends in 5 minutes',
      'Study ended',
      'Windows',
      'Trash',
    ]);
    day.close();
  });

  it('moves a weekly routine to the front once its block is on the calendar', async () => {
    const plants = toTaskWithSteps('Plants', [{ title: 'Plants', estimateSeconds: 600 }]);
    const rent = toTaskWithSteps('Rent', [{ title: 'Rent', estimateSeconds: 600 }]);
    const weekly = toRoutine('Weekly', [plants]);
    const day = new CalendarDay({
      tasks: [rent, plants],
      routines: [weekly],
      blocks: [toTestBlock('Garden', { entries: toEntries([weekly]) })],
    });
    await day.openAt('07:00');
    const runnableTexts = ['Rent', 'Weekly', 'Plants', 'Weekly complete'];
    const before = listSpeechTexts(day, runnableTexts);

    await day.changeEvents([toTimedEvent('garden', 'Garden', ['18:00', '19:00'])]);

    expect(before).toEqual(['Rent', 'Weekly', 'Plants', 'Weekly complete']);
    expect(listSpeechTexts(day, runnableTexts)).toEqual([
      'Garden',
      'Weekly',
      'Plants',
      'Weekly complete',
      'Garden ends in 5 minutes',
      'Garden ended',
      'Rent',
    ]);
    day.close();
  });
});
