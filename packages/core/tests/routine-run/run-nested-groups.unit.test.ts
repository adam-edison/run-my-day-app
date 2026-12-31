import { describe, expect, it } from 'vitest';

import { toSettledTask } from '../../src/routine-run/background-step-end.helpers';
import { toRunOutline, toRunPlaces } from '../../src/routine-run/routine-run';
import { toRunPlan } from '../../src/routine-run/run-plan.helpers';
import { newYorkHistory } from '../_fixtures/routine-run/routine-run';
import { toRows, toTexts } from '../_fixtures/routine-run/tabata';
import { toTaskPlan as toPlan } from '../_fixtures/routine-run/task-plan';
import { toPushUpWorkout } from '../_fixtures/task/push-up-workout';

const now = '2026-12-16T12:00:00.000Z';

describe('a run of a group inside a group', () => {
  it('plays 10 x (Down, Up), then Rest, three times', () => {
    const texts = toTexts(toPlan(toPushUpWorkout()).steps);

    expect(texts).toHaveLength(63);
    expect(texts.slice(0, 4)).toEqual([
      'Down 1/3 1/10',
      'Up 1/3 1/10',
      'Down 1/3 2/10',
      'Up 1/3 2/10',
    ]);
    expect(texts.slice(18, 23)).toEqual([
      'Down 1/3 10/10',
      'Up 1/3 10/10',
      'Rest 1/3',
      'Down 2/3 1/10',
      'Up 2/3 1/10',
    ]);
    expect(texts.slice(-2)).toEqual(['Up 3/3 10/10', 'Rest 3/3']);
  });

  it('continues at set 2, rep 4 after a stop there', () => {
    const stopped = toPushUpWorkout({
      down: { outer: 1, inner: 3 },
      up: { outer: 1, inner: 3 },
      rest: { inner: 1 },
    });

    expect(toTexts(toPlan(stopped).steps).slice(0, 2)).toEqual(['Down 2/3 4/10', 'Up 2/3 4/10']);
  });

  it('continues at rep 4 of 5, at Rest of set 2, and ends after set 2 when the loops change', () => {
    const stopped = {
      down: { outer: 1, inner: 3 },
      up: { outer: 1, inner: 3 },
      rest: { inner: 1 },
    };
    const fiveReps = toTexts(toPlan(toPushUpWorkout({ ...stopped, repLoops: 5 })).steps);
    const twoReps = toTexts(toPlan(toPushUpWorkout({ ...stopped, repLoops: 2 })).steps);
    const twoSets = toTexts(toPlan(toPushUpWorkout({ ...stopped, setLoops: 2 })).steps);

    expect(fiveReps[0]).toBe('Down 2/3 4/5');
    expect(twoReps.slice(0, 2)).toEqual(['Rest 2/3', 'Down 3/3 1/2']);
    expect(twoSets.at(-1)).toBe('Rest 2/2');
  });

  it('plays the "Down" that was skipped in set 2, rep 4 again in the next run', () => {
    const stopped = toPushUpWorkout({
      down: { outer: 1, inner: 3 },
      up: { outer: 1, inner: 4 },
      rest: { inner: 1 },
    });

    expect(toTexts(toPlan(stopped).steps).slice(0, 3)).toEqual([
      'Down 2/3 4/10',
      'Down 2/3 5/10',
      'Up 2/3 5/10',
    ]);
  });

  it('gives the elapsed time of an interrupted step only to set 2, rep 4', () => {
    const stopped = toPushUpWorkout({
      down: { outer: 1, inner: 3 },
      up: { outer: 1, inner: 3 },
      rest: { inner: 1 },
    });
    const steps = stopped.steps.map(step =>
      step.id === 'down' ? { ...step, status: 'interrupted' as const, elapsedSeconds: 2 } : step
    );

    const { steps: runSteps } = toPlan({ ...stopped, steps });

    expect(toTexts(runSteps.slice(0, 1))).toEqual(['Down 2/3 4/10']);
    expect(runSteps[0]?.elapsedSeconds).toBe(2);
    expect(runSteps.slice(1).every(step => step.elapsedSeconds === 0)).toBe(true);
  });

  it('plays all 86,400 loops of a step in 288 x 300 rounds', () => {
    const task = toPushUpWorkout({ setLoops: 288, repLoops: 300 });
    const onlyDown = { ...task, steps: task.steps.filter(step => step.id === 'down') };

    const { steps } = toPlan(onlyDown);

    expect(steps).toHaveLength(86_400);
    expect(toTexts(steps.slice(-1))).toEqual(['Down 288/288 300/300']);
  });

  it('plays "Down" once when it starts alone', () => {
    const task = toPushUpWorkout();
    const [step] = task.steps;
    const content = step === undefined ? [] : [{ type: 'step' as const, task, step }];

    const plans = content.map(started => toRunPlan(started, newYorkHistory, now));

    expect(plans.map(({ steps }) => toTexts(steps))).toEqual([['Down 1/3 1/10']]);
  });

  it('skips an empty group inside a group', () => {
    const task = toPushUpWorkout({ setLoops: 2 });
    const onlyRest = { ...task, steps: task.steps.filter(step => step.id === 'rest') };

    expect(toTexts(toPlan(onlyRest).steps)).toEqual(['Rest 1/2', 'Rest 2/2']);
  });

  it('gives each group the length of its items times its loops', () => {
    const [first] = toPlan(toPushUpWorkout()).steps;

    expect(first?.groups.map(group => [group.name, group.estimateSeconds])).toEqual([
      ['Set', 300],
      ['Rep', 40],
    ]);
  });
});

describe('the place of the current step in two groups', () => {
  it('shows both rounds with the outer one first, and leaves out a group with 1 loop', () => {
    const [down] = toPlan(
      toPushUpWorkout({
        down: { outer: 1, inner: 3 },
        up: { outer: 1, inner: 3 },
        rest: { inner: 1 },
      })
    ).steps;
    const [once] = toPlan(toPushUpWorkout({ setLoops: 1 })).steps;

    expect([down, once].flatMap(step => (step === undefined ? [] : [toRunPlaces(step)]))).toEqual([
      [
        { groupName: 'Set', positionText: '2 of 3' },
        { groupName: 'Rep', positionText: '4 of 10' },
      ],
      [{ groupName: 'Rep', positionText: '1 of 10' }],
    ]);
  });
});

describe('the outline of a run with a group inside a group', () => {
  it('opens both groups around "Up" of set 2, rep 4, each with its round', () => {
    const { steps } = toPlan(toPushUpWorkout());
    const currentIndex = toTexts(steps).indexOf('Up 2/3 4/10');
    const progress = { runId: 'run', steps, currentIndex, skippedIndexes: [], background: [] };

    const lines = toRunOutline(progress, new Set());

    expect(lines.map(line => line.depth)).toEqual([0, 1, 2, 3, 3, 2]);
    expect(toRows(lines)).toEqual([
      ['Push-up workout', '3 steps', 'keptOpen'],
      ['Set', '2 of 3', 'keptOpen'],
      ['Rep', '4 of 10', 'keptOpen'],
      ['Down', '', 'none'],
      ['Up', '', 'none'],
      ['Rest', '', 'none'],
    ]);
    expect(lines.map(line => line.phase)).toEqual([
      'left',
      'left',
      'left',
      'done',
      'current',
      'left',
    ]);
  });

  it('shows "Rep" as played while "Rest" of set 1 plays', () => {
    const { steps } = toPlan(toPushUpWorkout());
    const currentIndex = toTexts(steps).indexOf('Rest 1/3');
    const progress = { runId: 'run', steps, currentIndex, skippedIndexes: [], background: [] };

    const lines = toRunOutline(progress, new Set());

    expect(lines.map(({ name, detail, phase }) => [name, detail, phase])).toEqual([
      ['Push-up workout', '3 steps', 'left'],
      ['Set', '1 of 3', 'left'],
      ['Rep', '10 of 10', 'done'],
      ['Down', '', 'done'],
      ['Up', '', 'done'],
      ['Rest', '', 'current'],
    ]);
  });
});

describe('a background step in a group inside a group', () => {
  it('ends round 10 of set 3 as the last loop of the step, with the rounds of both groups', () => {
    const { steps } = toPlan(toPushUpWorkout());
    const lastIndex = toTexts(steps).indexOf('Down 3/3 10/10');
    const lastDown = steps
      .slice(lastIndex, lastIndex + 1)
      .map(step => ({ ...step, runsInBackground: true }));
    const source = { type: 'task' as const, id: 'workout' };

    const task = toSettledTask(
      {
        id: 'run:workout',
        hostRunId: 'run',
        origin: { runId: 'run', source, name: 'Push-up workout', position: 0 },
        timeZone: 'America/New_York',
        steps: lastDown,
        currentIndex: 0,
        startedAt: 0,
        extendedMilliseconds: 0,
        extensions: [],
        endedAt: null,
        ends: [],
        skippedStepIds: [],
      },
      3_600_000
    );

    expect(task.ends.map(({ save }) => save?.request)).toMatchObject([
      {
        run: {
          completionCount: 0,
          outerRoundCount: 3,
          roundCount: 10,
          loopCount: 1,
          isLastOfStep: true,
          isLastOfTask: true,
        },
      },
    ]);
  });
});
