import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startRoutine } from '../_fixtures/routine-run/background-run';
import {
  openMusicRun,
  readMusicNames,
  readRunMusic,
  toMusicRoutine,
  toMusicTask,
} from '../_fixtures/run-music/music-run';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the music of a step with loops', () => {
  it('starts Rock again in each loop and each round of Plank', async () => {
    const task = toMusicTask('Plank', [['Plank', 10, 'Rock']]);
    const group = { id: crypto.randomUUID(), name: 'Set', loopCount: 2, position: 0 };
    const steps = task.steps.map(step => ({ ...step, loopCount: 2, groupId: group.id }));
    const plank = { ...task, groups: [group], steps };
    const actor = await openMusicRun([toMusicRoutine('Workout', 'Calm', [plank])]);

    await startRoutine(actor, 'Workout');
    const firstLoop = readRunMusic(actor).layers;
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const secondLoop = readRunMusic(actor).layers;
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const secondRound = readRunMusic(actor).layers;

    expect(readMusicNames(actor)).toEqual(['Calm', 'Rock']);
    const keys = [firstLoop, secondLoop, secondRound].map(layers => layers[1]?.key);
    expect(new Set(keys).size).toBe(3);
    expect(secondRound[0]).toEqual(firstLoop[0]);
    actor.stop();
  });

  it('keeps Calm without a break in each loop of a Plank set to "What is already playing"', async () => {
    const task = toMusicTask('Plank', [['Plank', 10]]);
    const plank = { ...task, steps: task.steps.map(step => ({ ...step, loopCount: 2 })) };
    const actor = await openMusicRun([toMusicRoutine('Workout', 'Calm', [plank])]);

    await startRoutine(actor, 'Workout');
    const firstLoop = readRunMusic(actor).layers;
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(readMusicNames(actor)).toEqual(['Calm']);
    expect(readRunMusic(actor).layers).toEqual(firstLoop);
    actor.stop();
  });

  it('keeps the music of the last loop of Read during Write', async () => {
    const task = toMusicTask('Focus time', [
      ['Read', 10, 'Focus'],
      ['Write', 10],
    ]);
    const steps = task.steps.map((step, index) => ({ ...step, loopCount: index === 0 ? 2 : 1 }));
    const actor = await openMusicRun([toMusicRoutine('Work', 'Calm', [{ ...task, steps }])]);
    await startRoutine(actor, 'Work');
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const lastLoop = readRunMusic(actor).layers;

    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(readMusicNames(actor)).toEqual(['Calm', 'Focus']);
    expect(readRunMusic(actor).layers).toEqual(lastLoop);
    actor.stop();
  });
});

describe('the music of a background step', () => {
  it('goes on in Vacuum, stops for the music of Dust, and goes on again in Fold', async () => {
    const laundry = toMusicTask('Laundry', [
      ['Wash', 20, 'Rock', 'background'],
      ['Fold', 10],
    ]);
    const vacuum = toMusicTask('Vacuum', [['Vacuum', 10]]);
    const dust = toMusicTask('Dust', [['Dust', 10, 'Focus']]);
    const housework = toMusicRoutine('Housework', 'Calm', [laundry, vacuum, dust]);
    const actor = await openMusicRun([housework]);

    await startRoutine(actor, 'Housework');
    const inVacuum = readMusicNames(actor);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const inDust = readMusicNames(actor);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(inVacuum).toEqual(['Calm', 'Rock']);
    expect(inDust).toEqual(['Calm', 'Rock', 'Focus']);
    expect(readMusicNames(actor)).toEqual(['Calm', 'Rock']);
    actor.stop();
  });

  it('is replaced by the music of Dry when Dry starts by itself after Wash', async () => {
    const laundry = toMusicTask('Laundry', [
      ['Wash', 20, 'Rock', 'background'],
      ['Dry', 20, 'Focus', 'background'],
      ['Fold', 10],
    ]);
    const vacuum = toMusicTask('Vacuum', [['Vacuum', 60]]);
    const housework = toMusicRoutine('Housework', 'Calm', [laundry, vacuum]);
    const actor = await openMusicRun([housework]);

    await startRoutine(actor, 'Housework');
    const duringWash = readMusicNames(actor);
    await vi.advanceTimersByTimeAsync(20 * MINUTE);
    const duringDry = readMusicNames(actor);
    await vi.advanceTimersByTimeAsync(20 * MINUTE);

    expect(duringWash).toEqual(['Calm', 'Rock']);
    expect(duringDry).toEqual(['Calm', 'Focus']);
    expect(readMusicNames(actor)).toEqual(['Calm', 'Focus']);
    actor.stop();
  });

  it('is over when Fold comes back in Cook dinner, which keeps its own Jazz', async () => {
    const laundry = toMusicTask('Laundry', [
      ['Wash', 20, 'Rock', 'background'],
      ['Fold', 10],
    ]);
    const sauce = toMusicTask('Sauce', [
      ['Chop onions', 25],
      ['Stir', 20],
    ]);
    const actor = await openMusicRun([
      toMusicRoutine('Housework', 'What is already playing', [laundry]),
      toMusicRoutine('Cook dinner', 'Jazz', [sauce]),
    ]);
    await startRoutine(actor, 'Housework');
    await startRoutine(actor, 'Cook dinner');
    const inChopOnions = readMusicNames(actor);

    await vi.advanceTimersByTimeAsync(50 * MINUTE);

    expect(inChopOnions).toEqual(['Rock', 'Jazz']);
    expect(readMusicNames(actor)).toEqual(['Jazz']);
    actor.stop();
  });
});
