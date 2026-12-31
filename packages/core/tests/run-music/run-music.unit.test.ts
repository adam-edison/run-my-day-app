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

describe('the music of a routine that runs', () => {
  it('plays Focus over Calm in Read and Write, and Calm again in Make bed', async () => {
    const focusTime = toMusicTask('Focus time', [
      ['Read', 10, 'Focus'],
      ['Write', 10, 'What is already playing'],
    ]);
    const makeBed = toMusicTask('Make bed', [['Make bed', 10]]);
    const actor = await openMusicRun([toMusicRoutine('Morning', 'Calm', [focusTime, makeBed])]);

    await startRoutine(actor, 'Morning');
    const inRead = readRunMusic(actor);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const inWrite = readRunMusic(actor);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(inRead.layers.map(({ music }) => music)).toEqual([
      { type: 'playlist', playlistId: 'Calm' },
      { type: 'playlist', playlistId: 'Focus' },
    ]);
    expect(inWrite.layers).toEqual(inRead.layers);
    expect(readMusicNames(actor)).toEqual(['Calm']);
    actor.stop();
  });

  it('has no music of its own when every setting is "What is already playing"', async () => {
    const makeBed = toMusicTask('Make bed', [['Make bed', 10]]);
    const morning = toMusicRoutine('Morning', 'What is already playing', [makeBed]);
    const actor = await openMusicRun([morning]);

    await startRoutine(actor, 'Morning');

    expect(readRunMusic(actor)).toMatchObject({ phase: 'running', layers: [] });
    actor.stop();
  });

  it('keeps Calm when you choose Jazz for the routine after its start', async () => {
    const makeBed = toMusicTask('Make bed', [['Make bed', 10]]);
    const shower = toMusicTask('Shower', [['Shower', 10]]);
    const routines = [toMusicRoutine('Morning', 'Calm', [makeBed, shower])];
    const actor = await openMusicRun(routines);

    await startRoutine(actor, 'Morning');
    routines[0] = toMusicRoutine('Morning', 'Jazz', [makeBed, shower]);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(readMusicNames(actor)).toEqual(['Calm']);
    actor.stop();
  });

  it('plays Rock in the inner Workout, nothing in Rest, and Calm again in Shower', async () => {
    const pushUps = toMusicTask('Push-up task', [
      ['10 push-ups', 10],
      ['Rest', 10, 'No music'],
    ]);
    const shower = toMusicTask('Shower', [['Shower', 10]]);
    const workout = toMusicRoutine('Workout', 'Rock', [pushUps]);
    const actor = await openMusicRun([toMusicRoutine('Morning', 'Calm', [workout, shower])]);

    await startRoutine(actor, 'Morning');
    const inPushUps = readMusicNames(actor);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const inRest = readMusicNames(actor);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const inShower = readMusicNames(actor);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(inPushUps).toEqual(['Calm', 'Rock']);
    expect(inRest).toEqual(['Calm', 'Rock', 'No music']);
    expect(inShower).toEqual(['Calm']);
    expect(readRunMusic(actor)).toMatchObject({ phase: 'none', layers: [] });
    actor.stop();
  });

  it('starts the music of a step again in each round of its group, but not in each loop', async () => {
    const task = toMusicTask('Squats', [['Squats', 10, 'Rock']]);
    const group = { id: crypto.randomUUID(), name: 'Set', loopCount: 2, position: 0 };
    const steps = task.steps.map(step => ({ ...step, loopCount: 2, groupId: group.id }));
    const squats = { ...task, groups: [group], steps };
    const morning = toMusicRoutine('Morning', 'What is already playing', [squats]);
    const actor = await openMusicRun([morning]);

    await startRoutine(actor, 'Morning');
    const firstLoop = readRunMusic(actor).layers;
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const secondLoop = readRunMusic(actor).layers;
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const secondRound = readRunMusic(actor).layers;

    expect(secondLoop).toEqual(firstLoop);
    expect(secondRound).toHaveLength(1);
    expect(secondRound[0]?.key).not.toBe(firstLoop[0]?.key);
    actor.stop();
  });

  it('is paused with the run, and is over when the run is stopped', async () => {
    const makeBed = toMusicTask('Make bed', [['Make bed', 10]]);
    const actor = await openMusicRun([toMusicRoutine('Morning', 'Calm', [makeBed])]);
    await startRoutine(actor, 'Morning');

    actor.send({ type: 'paused' });
    const paused = readRunMusic(actor);
    actor.send({ type: 'stopConfirmed' });

    expect(paused).toMatchObject({ phase: 'paused', layers: [{ music: { playlistId: 'Calm' } }] });
    expect(readRunMusic(actor)).toMatchObject({ phase: 'none', layers: [] });
    actor.stop();
  });

  it('puts the music of a second routine over the music of the first one', async () => {
    const sweep = toMusicTask('Sweep floor', [['Sweep floor', 30]]);
    const brush = toMusicTask('Brush teeth', [['Brush teeth', 5]]);
    const actor = await openMusicRun([
      toMusicRoutine('Cleaning', 'Calm', [sweep]),
      toMusicRoutine('Bedtime', 'Sleep', [brush]),
    ]);
    await startRoutine(actor, 'Cleaning');

    await startRoutine(actor, 'Bedtime');
    const inBedtime = readMusicNames(actor);
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    expect(inBedtime).toEqual(['Calm', 'Sleep']);
    expect(readMusicNames(actor)).toEqual(['Calm']);
    expect(readRunMusic(actor).phase).toBe('paused');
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
