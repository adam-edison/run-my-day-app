import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  openRunAt,
  playUntil,
  readBackground,
  readCurrent,
  startRoutine,
  toLaundry,
  toStepTask,
} from '../_fixtures/routine-run/background-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('loops, skips, and added time around a background step', () => {
  it('ends Wash one minute later after you add a minute, and keeps the time of Vacuum', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [toLaundry(), toStepTask('Vacuum', [['Vacuum', 46]])],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');

    const [task] = actor.getSnapshot().context.background;
    actor.send({ type: 'backgroundExtended', id: task?.id ?? '', addedSeconds: 60 });
    const added = readBackground(actor);
    await playUntil('09:51');
    const afterVacuum = readCurrent(actor);

    expect(added).toEqual(['Wash, 41 min']);
    expect(afterVacuum).toBe('Housework: Load dryer, running');
    actor.stop();
  });

  it('runs both loops of Soak one after another in the background, and then Rinse comes back', async () => {
    const task = toStepTask('Beans', [
      ['Soak', 10, 'background'],
      ['Rinse', 5],
    ]);
    const steps = task.steps.map(step =>
      step.title === 'Soak' ? { ...step, loopCount: 2 } : step
    );
    const { actor } = await openRunAt('09:00', {
      Cooking: [{ ...task, steps }, toStepTask('Vacuum', [['Vacuum', 15]])],
    });
    await startRoutine(actor, 'Cooking');

    await playUntil('09:12');
    const secondLoop = readBackground(actor);
    await playUntil('09:20');
    const back = readCurrent(actor);

    expect(secondLoop).toEqual(['Soak, 8 min']);
    expect(back).toBe('Cooking: Rinse, running');
    actor.stop();
  });

  it('sends the task to the background in each of the 2 rounds of a group', async () => {
    const task = toStepTask('Bake', [
      ['Fill tray', 5],
      ['Oven', 10, 'background'],
    ]);
    const group = { id: 'tray', name: 'Tray', loopCount: 2, position: 0 };
    const steps = task.steps.map(step => ({ ...step, groupId: 'tray' }));
    const { actor } = await openRunAt('09:00', { Cooking: [{ ...task, groups: [group], steps }] });
    await startRoutine(actor, 'Cooking');

    await playUntil('09:05');
    const firstOven = [readCurrent(actor), ...readBackground(actor)];
    await playUntil('09:15');
    const secondTray = readCurrent(actor);
    await playUntil('09:20');
    const secondOven = [readCurrent(actor), ...readBackground(actor)];
    await playUntil('09:30');
    const end = readCurrent(actor);

    expect(firstOven).toEqual(['Cooking: nothing, waiting', 'Oven, 10 min']);
    expect(secondTray).toBe('Cooking: Fill tray, running');
    expect(secondOven).toEqual(['Cooking: nothing, waiting', 'Oven, 10 min']);
    expect(end).toBe('Cooking: nothing, complete');
    actor.stop();
  });

  it('starts Dry after you skip Load dryer, and goes on with Sweep after you skip the whole task', async () => {
    const routine = [
      toLaundry(),
      toStepTask('Tidy', [
        ['Wipe counters', 47],
        ['Sweep', 5],
      ]),
    ];
    const { actor } = await openRunAt('09:00', { Housework: routine });
    await startRoutine(actor, 'Housework');
    await playUntil('09:52');

    actor.send({ type: 'stepSkipped' });
    const afterSkip = [readCurrent(actor), ...readBackground(actor)];
    await playUntil('09:57');
    await playUntil('11:22');
    const fold = readCurrent(actor);
    actor.send({ type: 'taskSkipped' });
    const afterTaskSkip = readCurrent(actor);

    expect(afterSkip).toEqual(['Housework: Sweep, running', 'Dry, 90 min']);
    expect(fold).toBe('Housework: Fold, running');
    expect(afterTaskSkip).toBe('Housework: nothing, complete');
    actor.stop();
  });

  it('goes on with the returned Load dryer when you skip the task Tidy around it', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [
        toLaundry(),
        toStepTask('Tidy', [
          ['Wipe counters', 47],
          ['Sweep', 5],
        ]),
        toStepTask('Garden', [['Water plants', 10]]),
      ],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:51');

    actor.send({ type: 'taskSkipped' });
    const afterSkip = readCurrent(actor);
    actor.send({ type: 'taskSkipped' });
    const afterSecondSkip = readCurrent(actor);

    expect(afterSkip).toBe('Housework: Load dryer, running');
    expect(afterSecondSkip).toBe('Housework: Water plants, running');
    actor.stop();
  });
});
