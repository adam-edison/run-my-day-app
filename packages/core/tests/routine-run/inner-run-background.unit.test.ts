import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import { toRunLines } from '../_fixtures/routine-run/logged-run';
import {
  openRunAt,
  playUntil,
  readCurrent,
  startRoutine,
  toStepTask,
} from '../_fixtures/routine-run/background-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the run of a routine inside a routine, with a task in the background', () => {
  it('keeps Housework open during Shower, and completes it at 08:50 with Load dryer', async () => {
    const housework = toRoutine('Housework', [
      toStepTask('Laundry', [
        ['Load washer', 5],
        ['Wash', 30, 'background'],
        ['Load dryer', 5],
      ]),
      toStepTask('Vacuum', [['Vacuum', 10]]),
    ]);
    const { actor, runLogApi } = await openRunAt('08:00', {
      'Morning routine': [
        housework,
        toStepTask('Shower', [['Shower', 30]]),
        toStepTask('Breakfast', [['Breakfast', 15]]),
      ],
    });
    await startRoutine(actor, 'Morning routine');

    await playUntil('08:44');
    const duringShower = toRunLines(runLogApi);
    await playUntil('08:46');
    const afterShower = readCurrent(actor);
    await playUntil('09:06');

    const [houseworkEnd] = runLogApi.recordRunEnd.mock.calls;
    expect(duringShower).toEqual(['08:00 Morning routine started', '08:00 Housework started']);
    expect(afterShower).toBe('Morning routine: Load dryer, running');
    expect(toRunLines(runLogApi)).toEqual([
      '08:00 Morning routine started',
      '08:00 Housework started',
      '08:50 Housework complete',
      '09:05 Morning routine complete',
    ]);
    expect(houseworkEnd?.[0].doneStepCount).toBe(4);
    actor.stop();
  });

  it('completes Dishes at 08:25, when its dishwasher ends during Shower', async () => {
    const dishes = toRoutine('Dishes', [
      toStepTask('Dishwasher', [
        ['Load it', 5],
        ['Run it', 20, 'background'],
      ]),
    ]);
    const { actor, runLogApi } = await openRunAt('08:00', {
      'Morning routine': [dishes, toStepTask('Shower', [['Shower', 30]])],
    });
    await startRoutine(actor, 'Morning routine');

    await playUntil('08:36');

    const [dishesEnd] = runLogApi.recordRunEnd.mock.calls;
    expect(toRunLines(runLogApi)).toEqual([
      '08:00 Morning routine started',
      '08:00 Dishes started',
      '08:25 Dishes complete',
      '08:35 Morning routine complete',
    ]);
    expect(dishesEnd?.[0].doneStepCount).toBe(2);
    actor.stop();
  });

  it('gives Housework one run when Load dryer returns between Vacuum and Dust', async () => {
    const housework = toRoutine('Housework', [
      toStepTask('Laundry', [
        ['Load washer', 5],
        ['Wash', 10, 'background'],
        ['Load dryer', 5],
      ]),
      toStepTask('Vacuum', [['Vacuum', 20]]),
      toStepTask('Dust', [['Dust', 10]]),
    ]);
    const { actor, runLogApi } = await openRunAt('08:00', {
      'Morning routine': [housework, toStepTask('Shower', [['Shower', 10]])],
    });
    await startRoutine(actor, 'Morning routine');

    await playUntil('08:27');
    const afterVacuum = readCurrent(actor);
    await playUntil('08:51');

    const [houseworkEnd] = runLogApi.recordRunEnd.mock.calls;
    expect(afterVacuum).toBe('Morning routine: Load dryer, running');
    expect(toRunLines(runLogApi)).toEqual([
      '08:00 Morning routine started',
      '08:00 Housework started',
      '08:40 Housework complete',
      '08:50 Morning routine complete',
    ]);
    expect(houseworkEnd?.[0].doneStepCount).toBe(5);
    actor.stop();
  });

  it('ends both runs as incomplete when you stop Morning routine during Shower, before the wash ends', async () => {
    const housework = toRoutine('Housework', [
      toStepTask('Laundry', [
        ['Wash', 30, 'background'],
        ['Load dryer', 5],
      ]),
    ]);
    const { actor, runLogApi } = await openRunAt('08:00', {
      'Morning routine': [housework, toStepTask('Shower', [['Shower', 20]])],
    });
    await startRoutine(actor, 'Morning routine');
    await playUntil('08:10');

    actor.send({ type: 'stopConfirmed' });
    await playUntil('08:11');

    expect(toRunLines(runLogApi)).toEqual([
      '08:00 Morning routine started',
      '08:00 Housework started',
      '08:10 Housework incomplete',
      '08:10 Morning routine incomplete',
    ]);
    actor.stop();
  });

  it('completes Housework when Load dryer is done in Stretch while Morning routine is paused', async () => {
    const housework = toRoutine('Housework', [
      toStepTask('Laundry', [
        ['Wash', 30, 'background'],
        ['Load dryer', 5],
      ]),
    ]);
    const { actor, runLogApi } = await openRunAt('08:00', {
      'Morning routine': [housework, toStepTask('Shower', [['Shower', 60]])],
      Stretch: [
        toStepTask('Stretch', [
          ['Hamstrings', 25],
          ['Shoulders', 10],
        ]),
      ],
    });
    await startRoutine(actor, 'Morning routine');
    await playUntil('08:10');
    await startRoutine(actor, 'Stretch');

    await playUntil('08:34');
    const duringHamstrings = toRunLines(runLogApi);
    await playUntil('08:41');

    expect(duringHamstrings).not.toContain('08:30 Housework complete');
    expect(toRunLines(runLogApi)).toContain('08:40 Housework complete');
    actor.stop();
  });
});
