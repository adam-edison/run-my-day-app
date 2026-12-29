import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  listGoingRuns,
  listNextSteps,
  toBackgroundSteps,
  toBackgroundTimeLeft,
  toRoutineRunState,
  toRunListState,
  toRunOutline,
  toRunPositionText,
} from '../../src/routine-run/routine-run';
import {
  openRunAt,
  playUntil,
  readCurrent,
  startRoutine,
  toLaundry,
  toStepTask,
} from '../_fixtures/routine-run/background-run';
import { toRunStore } from '../_fixtures/routine-run/routine-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('where a task in the background plays and shows', () => {
  it('leaves Laundry out of a new Housework while paused Stretch still plays it', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [toLaundry(), toStepTask('Vacuum', [['Vacuum', 60]])],
      Stretch: [toStepTask('Stretch', [['Hamstrings', 40]])],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');
    actor.send({ type: 'stopConfirmed' });
    await startRoutine(actor, 'Stretch');
    await playUntil('09:51');
    const inStretch = readCurrent(actor);

    await startRoutine(actor, 'Housework');
    const { steps } = toRoutineRunState(actor.getSnapshot());

    expect(inStretch).toBe('Stretch: Load dryer, running');
    expect(steps.map(step => step.stepTitle)).toEqual(['Vacuum']);
    actor.stop();
  });

  it('plays Sweep before Load dryer when the device slept while Dust ended, and then Wash', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [
        toLaundry(),
        toStepTask('Dust', [['Dust', 40]]),
        toStepTask('Sweep', [['Sweep', 30]]),
      ],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:20');

    vi.setSystemTime(Date.parse('2026-12-16T10:10:00.000Z'));
    actor.send({ type: 'backgroundTimeUp' });
    const { steps, currentIndex } = toRoutineRunState(actor.getSnapshot());
    const left = steps.slice(currentIndex).map(step => step.stepTitle);

    expect(left).toEqual(['Dust', 'Sweep']);
    actor.stop();
  });

  it('keeps Wash and Dry in the list and in the count after Fold comes back', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [
        toStepTask('Laundry', [
          ['Wash', 10, 'background'],
          ['Dry', 10, 'background'],
          ['Fold', 10],
        ]),
        toStepTask('Floors', [['Vacuum', 25]]),
      ],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:05');
    const during = toRoutineRunState(actor.getSnapshot());
    await playUntil('09:26');
    const after = toRoutineRunState(actor.getSnapshot());

    const duringLines = toRunOutline(during, new Set());
    const openedLaundry = new Set([duringLines[0]?.key ?? '']);
    const afterLines = toRunOutline(after, openedLaundry);
    expect(duringLines.map(line => `${line.name}, ${line.phase}`)).toEqual([
      'Laundry, left',
      'Wash, background',
      'Dry, left',
      'Fold, left',
      'Floors, left',
      'Vacuum, current',
    ]);
    expect(afterLines.map(line => `${line.name}, ${line.phase}`)).toEqual([
      'Laundry, done',
      'Wash, done',
      'Dry, done',
      'Floors, done',
      'Laundry, left',
      'Fold, current',
    ]);
    expect([during, after].map(toRunPositionText)).toEqual(['Step 3 of 4', 'Step 4 of 4']);
    actor.stop();
  });

  it('counts Housework as going while it waits for Wash under Stretch', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [toLaundry()],
      Stretch: [toStepTask('Stretch', [['Hamstrings', 40]])],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');
    await startRoutine(actor, 'Stretch');

    const goingRuns = listGoingRuns(actor.getSnapshot());
    const { waitingRuns } = toRunListState(actor.getSnapshot());

    expect(goingRuns).toMatchObject([
      { sourceId: 'Housework', phase: 'waiting' },
      { sourceId: 'Stretch', phase: 'running' },
    ]);
    expect(waitingRuns).toEqual([]);
    actor.stop();
  });

  it('shows no more than the full time of Wash when the clock of the screen is a moment behind', async () => {
    const { actor } = await openRunAt('09:00', { Housework: [toLaundry()] });
    await startRoutine(actor, 'Housework');
    await playUntil('09:05');

    const lateScreen = Date.now() - 200;
    const atStart = toBackgroundSteps(toRoutineRunState(actor.getSnapshot()));
    const [task] = actor.getSnapshot().context.background;
    actor.send({ type: 'backgroundExtended', id: task?.id ?? '', addedSeconds: 60 });
    const afterMinute = toBackgroundSteps(toRoutineRunState(actor.getSnapshot()));

    const timesLeft = [...atStart, ...afterMinute].map(step =>
      toBackgroundTimeLeft(step, lateScreen)
    );
    expect(timesLeft).toEqual([45 * 60 * 1000, 46 * 60 * 1000]);
    actor.stop();
  });

  it('names Load dryer as next when the step that ends first is the last one of its task', async () => {
    const { actor } = await openRunAt('19:00', {
      Evening: [
        toStepTask('Dishwasher', [['Run it', 10, 'background']]),
        toStepTask('Laundry', [
          ['Wash', 20, 'background'],
          ['Load dryer', 5],
        ]),
      ],
    });
    await startRoutine(actor, 'Evening');

    const next = listNextSteps(toRoutineRunState(actor.getSnapshot()));

    expect(next.map(step => step.stepTitle)).toEqual(['Load dryer']);
    actor.stop();
  });

  it('shows Stretch after a restart, when you paused it after Housework began to wait', async () => {
    const runStore = toRunStore();
    const routines = {
      Housework: [
        toStepTask('Dishwasher', [['Run it', 70, 'background']]),
        toStepTask('Laundry', [['Dry', 180, 'background']]),
      ],
      Stretch: [toStepTask('Stretch', [['Hamstrings', 90]])],
    };
    const { actor } = await openRunAt('09:00', routines, runStore);
    await startRoutine(actor, 'Housework');
    await startRoutine(actor, 'Stretch');
    await playUntil('10:00');
    actor.send({ type: 'paused' });
    await playUntil('10:20');
    actor.send({ type: 'closed' });
    actor.stop();

    const { actor: reopened } = await openRunAt('10:30', routines, runStore);

    expect(readCurrent(reopened)).toBe('Stretch: Hamstrings, paused');
    reopened.stop();
  });
});
