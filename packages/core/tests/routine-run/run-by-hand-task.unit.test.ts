import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import { openRunsByHand, toStepSource, toTaskOf } from '../_fixtures/routine-run/run-by-hand';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T19:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the status of a task that you start by hand', () => {
  it.each(['inbox', 'ready', 'started'] as const)(
    'plays the step Buy stamps, and then the rest of the task, when the task has the status %s',
    async status => {
      const task = toTaskOf(
        'Post office',
        [
          { title: 'Buy stamps', estimateSeconds: 60 },
          { title: 'Mail the letter', estimateSeconds: 60 },
        ],
        { status }
      );
      const { actor, start, readTask } = openRunsByHand(task);

      start(toStepSource(task, 'Buy stamps'));
      await vi.advanceTimersByTimeAsync(0);
      const stepRun = toRoutineRunState(actor.getSnapshot());
      await vi.advanceTimersByTimeAsync(MINUTE);
      start({ type: 'task', id: task.id });
      await vi.advanceTimersByTimeAsync(0);
      const taskRun = toRoutineRunState(actor.getSnapshot());
      await vi.advanceTimersByTimeAsync(MINUTE);

      expect(stepRun.steps.map(step => step.stepTitle)).toEqual(['Buy stamps']);
      expect(taskRun.steps.map(step => step.stepTitle)).toEqual(['Mail the letter']);
      expect(readTask().status).toBe('done');
      actor.stop();
    }
  );

  it.each(['done', 'canceled', 'archived'] as const)(
    'plays nothing when the task has the status %s',
    async status => {
      const task = toTaskOf('Post office', [{ title: 'Buy stamps' }], { status });
      const { actor, start } = openRunsByHand(task);

      start({ type: 'task', id: task.id });
      await vi.advanceTimersByTimeAsync(0);

      expect(toRoutineRunState(actor.getSnapshot()).steps).toEqual([]);
      actor.stop();
    }
  );
});

describe('the loops and rounds of a step that you start by hand', () => {
  it('plays loops 2 and 3 of 10 push-ups when 1 of its 3 loops is finished', async () => {
    const task = toTaskOf('Workout', [
      { title: '10 push-ups', estimateSeconds: 60, loopCount: 3, finishedLoops: 1 },
    ]);
    const { actor, start, readTask } = openRunsByHand(task);

    start(toStepSource(task, '10 push-ups'));
    await vi.advanceTimersByTimeAsync(0);
    const { steps } = toRoutineRunState(actor.getSnapshot());
    await vi.advanceTimersByTimeAsync(2 * MINUTE);

    expect(steps.map(step => step.loopNumber)).toEqual([2, 3]);
    expect(readTask().status).toBe('done');
    actor.stop();
  });

  it('plays one round of Plank in the group Core, and leaves the other two for later', async () => {
    const core = {
      id: '0f8a4c1e-52d7-4b39-8e6a-9c3d7f2b1a50',
      name: 'Core',
      loopCount: 3,
      position: 0,
    };
    const task = toTaskOf(
      'Workout',
      [
        { title: 'Plank', estimateSeconds: 60, groupId: core.id },
        { title: 'Rest', estimateSeconds: 30, groupId: core.id },
      ],
      { groups: [core] }
    );
    const { actor, start, readTask } = openRunsByHand(task);

    start(toStepSource(task, 'Plank'));
    await vi.advanceTimersByTimeAsync(MINUTE);
    const afterPlank = readTask();
    const { phase } = toRoutineRunState(actor.getSnapshot());
    start({ type: 'task', id: task.id });
    await vi.advanceTimersByTimeAsync(0);
    const { steps } = toRoutineRunState(actor.getSnapshot());

    expect(phase).toBe('complete');
    expect(afterPlank.status).toBe('ready');
    expect(afterPlank.steps[0]).toMatchObject({ status: 'ready', finishedRounds: 1 });
    expect(steps.map(step => [step.stepTitle, step.group?.roundNumber])).toEqual([
      ['Rest', 1],
      ['Plank', 2],
      ['Rest', 2],
      ['Plank', 3],
      ['Rest', 3],
    ]);
    actor.stop();
  });

  it('completes the task with the last round of Plank when every other step is done', async () => {
    const core = {
      id: '0f8a4c1e-52d7-4b39-8e6a-9c3d7f2b1a50',
      name: 'Core',
      loopCount: 3,
      position: 0,
    };
    const task = toTaskOf(
      'Workout',
      [
        { title: 'Plank', estimateSeconds: 60, groupId: core.id, finishedRounds: 2 },
        { title: 'Stretch', status: 'done' },
      ],
      { groups: [core] }
    );
    const { actor, start, readTask } = openRunsByHand(task);

    start(toStepSource(task, 'Plank'));
    await vi.advanceTimersByTimeAsync(MINUTE);

    expect(readTask().steps[0]?.status).toBe('done');
    expect(readTask().status).toBe('done');
    actor.stop();
  });

  it('keeps Clean kitchen open after Dishes ends while Floor is open', async () => {
    const task = toTaskOf('Clean kitchen', [
      { title: 'Dishes', estimateSeconds: 60 },
      { title: 'Floor', estimateSeconds: 60 },
    ]);
    const { actor, start, readTask } = openRunsByHand(task);

    start(toStepSource(task, 'Dishes'));
    await vi.advanceTimersByTimeAsync(MINUTE);

    expect(readTask().steps.map(step => step.status)).toEqual(['done', 'ready']);
    expect(readTask().status).toBe('ready');
    actor.stop();
  });
});

describe('the run of a task that you start by hand', () => {
  it('plays Counters and Floor of Clean kitchen, whose Dishes are done, and completes the task', async () => {
    const task = toTaskOf('Clean kitchen', [
      { title: 'Dishes', status: 'done', timeSpentSeconds: 600 },
      { title: 'Counters', estimateSeconds: 5 * 60 },
      { title: 'Floor', estimateSeconds: 10 * 60 },
    ]);
    const { actor, start, readTask } = openRunsByHand(task);

    start({ type: 'task', id: task.id });
    await vi.advanceTimersByTimeAsync(0);
    const { name, steps } = toRoutineRunState(actor.getSnapshot());
    await vi.advanceTimersByTimeAsync(15 * MINUTE);

    expect(name).toBe('Clean kitchen');
    expect(steps.map(step => step.stepTitle)).toEqual(['Counters', 'Floor']);
    expect(readTask().status).toBe('done');
    actor.stop();
  });

  it('starts Water plants a day before it is due, and moves it to the day after tomorrow', async () => {
    const task = toTaskOf('Water plants', [{ title: 'Water', estimateSeconds: 60 }], {
      due: { date: '2026-12-29', time: null, isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'stayOverdue',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    });
    const { actor, start, readTask } = openRunsByHand(task);

    start({ type: 'task', id: task.id });
    await vi.advanceTimersByTimeAsync(MINUTE);

    expect(readTask().due?.date).toBe('2026-12-30');
    expect(readTask().status).toBe('ready');
    actor.stop();
  });
});
