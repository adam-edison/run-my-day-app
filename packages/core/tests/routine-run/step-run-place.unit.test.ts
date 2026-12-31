import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import {
  openRunAt,
  playUntil,
  startRoutine,
  toStepTask,
} from '../_fixtures/routine-run/background-run';
import { openRunsByHand, toTaskOf } from '../_fixtures/routine-run/run-by-hand';
import { toTabataSets } from '../_fixtures/history-screen/tabata-sets';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T10:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the place that a run saves with each step run', () => {
  it('holds the set and the round of each step, and its position in the run', async () => {
    const tabata = toTabataSets();
    const { actor, runLogApi, start } = openRunsByHand(tabata);
    start({ type: 'task', id: tabata.id });
    await vi.advanceTimersByTimeAsync(27_000);
    actor.send({ type: 'stopConfirmed' });
    await vi.advanceTimersByTimeAsync(0);

    const { stepRuns = [] } = runLogApi.recordRunEnd.mock.calls[0]?.[0] ?? {};

    expect(stepRuns.map(({ place }) => place.position)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(stepRuns.at(-1)?.place).toEqual({
      position: 6,
      entryKey: `0:${tabata.id}`,
      routines: [],
      groups: [
        { id: 'set', name: 'Set', roundNumber: 2, roundCount: 3 },
        { id: 'round', name: 'Round', roundNumber: 1, roundCount: 2 },
      ],
      loopNumber: 1,
      loopCount: 1,
    });
    actor.stop();
  });

  it('says the set and the round of "Work" in both sets of "Tabata" in the routine "Workout"', async () => {
    const inRound = { groupId: 'round' };
    const steps = [
      { ...inRound, title: 'Work', estimateSeconds: 20 },
      { ...inRound, title: 'Rest', estimateSeconds: 10 },
      { title: 'Set break', estimateSeconds: 10, groupId: 'set' },
    ];
    const set = { id: 'set', name: 'Set', loopCount: 2, position: 0 };
    const round = { id: 'round', name: 'Round', loopCount: 8, position: 0, parentGroupId: 'set' };
    const tabata = toTaskOf('Tabata', steps, { groups: [set, round] });
    const { actor, runLogApi } = await openRunAt('08:00', { Workout: [tabata] });
    await startRoutine(actor, 'Workout');
    await playUntil('08:10');

    const end = runLogApi.recordRunEnd.mock.calls[0]?.[0];
    const stepRuns = end?.stepRuns ?? [];
    const texts = stepRuns.map(({ startedAt, realSeconds, place }) => {
      const endsAt = new Date(Date.parse(startedAt) + realSeconds * 1000).toISOString();
      const groups = place.groups.map(
        ({ name, roundNumber, roundCount }) => `${name} ${roundNumber} of ${roundCount}`
      );
      const loop = `loop ${place.loopNumber} of ${place.loopCount}`;
      return [endsAt.slice(11, 16), ...groups, loop].join(', ');
    });

    expect(end).toHaveProperty('routineName', 'Workout');
    expect(texts[0]).toBe('08:00, Set 1 of 2, Round 1 of 8, loop 1 of 1');
    expect(texts[17]).toBe('08:04, Set 2 of 2, Round 1 of 8, loop 1 of 1');
    actor.stop();
  });

  it('names the inner routine around a task, and the inner run names its outer run', async () => {
    const cleaning = toRoutine('Cleaning', [toStepTask('Counters', [['Wipe', 5]])]);
    const { actor, runLogApi } = await openRunAt('10:00', { Evening: [cleaning] });
    await startRoutine(actor, 'Evening');
    await playUntil('10:06');

    const starts = runLogApi.recordRunStart.mock.calls.map(([record]) => record);
    const ends = runLogApi.recordRunEnd.mock.calls.map(([record]) => record);

    expect(ends.at(-1)?.stepRuns.map(({ place }) => place.routines)).toEqual([
      [{ key: `0:${cleaning.id}`, name: 'Cleaning' }],
    ]);
    expect(starts[1]).toMatchObject({ routineName: 'Cleaning', outerRunId: starts[0]?.runId });
    expect(ends[0]).toMatchObject({ routineName: 'Cleaning', outerRunId: starts[0]?.runId });
    expect(ends[1]).not.toHaveProperty('outerRunId');
    actor.stop();
  });

  it('keeps the position and the inner routine of a step that ended in the background', async () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 10, 'background'],
      ['Fold', 5],
    ]);
    const chores = toRoutine('Chores', [laundry]);
    const { actor, runLogApi } = await openRunAt('10:00', {
      Housework: [chores, toStepTask('Tidy', [['Wipe', 20]])],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('10:26');

    const end = runLogApi.recordRunEnd.mock.calls.at(-1)?.[0];
    const places = end?.stepRuns.map(({ stepId, place }) => [
      laundry.steps.find(step => step.id === stepId)?.title ?? 'Wipe',
      place.position,
      place.entryKey,
      place.routines.map(({ name }) => name),
    ]);

    expect(places).toEqual([
      ['Wash', 0, `0:${laundry.id}`, ['Chores']],
      ['Wipe', 1, expect.stringMatching(/^1:/), []],
      ['Fold', 2, `0:${laundry.id}`, ['Chores']],
    ]);
    actor.stop();
  });

  it('sends the run with each step that it marks done', async () => {
    const task = toStepTask('Tidy', [['Wipe', 1]]);
    const { actor, runLogApi, markStepDone } = await openRunAt('10:00', { Evening: [task] });
    await startRoutine(actor, 'Evening');
    await playUntil('10:02');

    const runId = runLogApi.recordRunStart.mock.calls[0]?.[0].runId;

    expect(runId).toBeDefined();
    expect(markStepDone.mock.calls.map(([request]) => request.run?.runId)).toEqual([runId]);
    actor.stop();
  });
});
