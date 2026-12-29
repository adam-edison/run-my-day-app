import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import {
  openRunAt,
  playUntil,
  readBackground,
  readCurrent,
  startRoutine,
  toStepTask,
} from '../_fixtures/routine-run/background-run';
import { toRecordedName } from '../_fixtures/routine-run/logged-run';
import { toRunStore } from '../_fixtures/routine-run/routine-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the record of a run with a task in the background', () => {
  it('records Housework as incomplete when you stop Stretch during Fold', async () => {
    const { actor, runLogApi } = await openRunAt('10:00', {
      Housework: [
        toStepTask('Laundry', [
          ['Dry', 30, 'background'],
          ['Fold', 10],
        ]),
      ],
      Stretch: [
        toStepTask('Stretch', [
          ['Hamstrings', 25],
          ['Shoulders', 10],
        ]),
      ],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('10:10');
    await startRoutine(actor, 'Stretch');
    await playUntil('10:37');

    actor.send({ type: 'stopConfirmed' });
    await playUntil('10:38');

    const ends = runLogApi.recordRunEnd.mock.calls.map(
      ([end]) => `${toRecordedName(end)}, ${end.outcome}`
    );
    expect(ends.sort()).toEqual(['Housework, incomplete', 'Stretch, incomplete']);
    expect(readCurrent(actor)).toBe('Stretch: Fold, stopped');
    actor.stop();
  });

  it('records Dry and its added minute in the run that plays Fold, when Dry ends after a stop', async () => {
    const laundry = toStepTask('Laundry', [
      ['Dry', 90, 'background'],
      ['Fold', 10],
    ]);
    const { actor, runLogApi } = await openRunAt('09:57', {
      Housework: [laundry, toStepTask('Vacuum', [['Vacuum', 60]])],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('10:00');
    actor.send({ type: 'stopConfirmed' });
    const [task] = actor.getSnapshot().context.background;
    actor.send({ type: 'backgroundExtended', id: task?.id ?? '', addedSeconds: 60 });

    await playUntil('11:38');

    expect(runLogApi.recordRunEnd.mock.calls[1]?.[0]).toMatchObject({
      routineName: 'Housework',
      outcome: 'complete',
      stepRuns: [
        { stepId: laundry.steps[0]?.id, outcome: 'done', realSeconds: 5460 },
        { stepId: laundry.steps[1]?.id, outcome: 'done', realSeconds: 600 },
      ],
      extensions: [{ stepId: laundry.steps[0]?.id, addedSeconds: 60 }],
    });
    actor.stop();
  });

  it('records Run it and says that it was not saved, when it ends after a stop and its task is gone', async () => {
    const dishwasher = toStepTask('Dishwasher', [['Run it', 90, 'background']]);
    const { actor, runLogApi } = await openRunAt('19:10', {
      Evening: [dishwasher, toStepTask('Tidy', [['Wipe counters', 60]])],
    });
    await startRoutine(actor, 'Evening');
    await playUntil('19:20');
    actor.send({ type: 'stopConfirmed' });

    await playUntil('20:41');

    const notes = actor.getSnapshot().context.runs.flatMap(run => run.snapshot.context.notes);
    expect(notes).toEqual([{ stepTitle: 'Run it', reason: 'deleted' }]);
    expect(runLogApi.recordRunEnd.mock.calls[1]?.[0]).toMatchObject({
      routineName: 'Evening',
      endedAt: '2026-12-16T20:40:00.000Z',
      outcome: 'complete',
      stepRuns: [{ stepId: dishwasher.steps[0]?.id, outcome: 'done', realSeconds: 5400 }],
    });
    expect(readBackground(actor)).toEqual([]);
    expect(toRoutineRunState(actor.getSnapshot())).toMatchObject({
      phase: 'complete',
      steps: [{ stepTitle: 'Run it' }],
    });
    actor.stop();
  });

  it('ends Evening at 20:40, when Run it ends, with the app closed from 20:00 to 22:00', async () => {
    const runStore = toRunStore();
    const routines = { Evening: [toStepTask('Dishwasher', [['Run it', 90, 'background']])] };
    const { actor } = await openRunAt('19:10', routines, runStore);
    await startRoutine(actor, 'Evening');
    await playUntil('20:00');
    actor.send({ type: 'closed' });
    actor.stop();

    const { actor: reopened, runLogApi } = await openRunAt('22:00', routines, runStore);

    expect(readCurrent(reopened)).toBe('Evening: nothing, complete');
    expect(runLogApi.recordRunEnd.mock.calls[0]?.[0]).toMatchObject({
      endedAt: '2026-12-16T20:40:00.000Z',
      outcome: 'complete',
    });
    reopened.stop();
  });
});
