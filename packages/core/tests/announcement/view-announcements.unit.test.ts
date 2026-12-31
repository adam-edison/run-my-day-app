import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRunnableTexts } from '../../src/announcement/announcement';
import { RunListener } from '../_fixtures/announcement/announced-run';
import { toTextsByTask } from '../_fixtures/announcement/runnable-items';
import { toSavedRoutine, toView } from '../_fixtures/routine/routine-views';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import { startViewRun, taggedCleaning, toErrand } from '../_fixtures/routine-run/view-run';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the announcements of a view in a routine', () => {
  it('says the name of each step of the view, and "Morning routine complete" after the last one', async () => {
    const shower = toStepTask('Shower', [['Wash', 10]]);
    const dust = toErrand('Dust');
    const vacuum = toErrand('Vacuum');
    const cleaning = toView('Cleaning view', { filter: taggedCleaning });
    const day = await startViewRun([shower, cleaning], { tasks: [shower, dust, vacuum] });
    const listener = new RunListener(day.requireActor(), { Wash: 1, Dust: 1, Vacuum: 1 });
    listener.addSpeech('Morning routine', 1);
    listener.addSpeech('Morning routine complete', 1);

    await vi.advanceTimersByTimeAsync(20 * MINUTE);

    expect(listener.readPlayed()).toEqual([
      '07:00:00 Morning routine',
      '07:00:01 Wash',
      '07:10:00 Dust',
      '07:15:00 Vacuum',
      '07:20:00 Morning routine complete',
    ]);
    day.close();
  });

  it('says "Resuming Laundry" before the next step of a task that you began earlier', async () => {
    const laundry = toErrand('Laundry');
    const [wash] = laundry.steps;
    const hang = toStepTask('Hang', [['Hang up', 5]]).steps;
    const washed = wash === undefined ? [] : [{ ...wash, status: 'done' as const }];
    const begun = { ...laundry, status: 'started' as const, steps: [...washed, ...hang] };
    const cleaning = toView('Cleaning view', { filter: taggedCleaning });
    const day = await startViewRun([cleaning], { tasks: [begun] });
    const listener = new RunListener(day.requireActor(), { 'Morning routine': 1, 'Hang up': 1 });
    listener.addSpeech('Resuming Laundry', 1);

    await vi.advanceTimersByTimeAsync(MINUTE);

    expect(listener.readPlayed()).toEqual([
      '07:00:00 Morning routine',
      '07:00:01 Resuming Laundry',
      '07:00:03 Hang up',
    ]);
    day.close();
  });

  it('prepares the speech of a routine with a view, and of each task that the view can show', () => {
    const dust = toErrand('Dust');
    const cleaning = toView('Cleaning view', { filter: taggedCleaning });

    const texts = toRunnableTexts({
      routines: [toSavedRoutine('Morning', [cleaning])],
      textsByTask: toTextsByTask([dust]),
    });

    expect(texts).toEqual(['Morning', 'Morning complete', 'Dust', 'Resuming Dust']);
  });
});
