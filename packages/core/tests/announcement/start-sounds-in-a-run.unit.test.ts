import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { StartSound } from '../../src/task/task';
import {
  startAnnouncedRun,
  toTaskWithSteps,
  toWorkout,
} from '../_fixtures/announcement/announced-run';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

const announcement: StartSound = { id: 'announcement', type: 'announcement' };
const whistle: StartSound = { id: 'whistle', type: 'ownSound', ownSoundId: 'whistle-file' };
const tickingClock: StartSound = {
  id: 'ticking clock',
  type: 'ownSound',
  ownSoundId: 'ticking-clock-file',
};

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the list of a step in the course of a run', () => {
  it('does not delay the next announcement by a list in which this device can play nothing', async () => {
    const morning = toRoutine('Morning', [
      toTaskWithSteps('Workout', [
        { title: 'Plank', estimateSeconds: 1, startSounds: [whistle] },
        { title: 'Rest', estimateSeconds: 60 },
      ]),
    ]);
    const { actor, listener } = await startAnnouncedRun(
      { ...morning, announcesStart: false },
      { Rest: 1 }
    );

    await vi.advanceTimersByTimeAsync(30 * SECOND);

    expect(listener.readPlayedSounds()).toEqual(['07:00:01.0 "Rest"']);
    actor.stop();
  });

  it('starts another announcement half a second after the whole list ends', async () => {
    const { actor, listener } = await startAnnouncedRun(
      toWorkout([
        { title: 'Plank', estimateSeconds: 2, startSounds: [announcement, tickingClock] },
        { title: 'Rest', estimateSeconds: 60 },
      ]),
      { Plank: 1, Rest: 1 },
      { fileSeconds: { 'ticking-clock-file': 6 } }
    );

    await vi.advanceTimersByTimeAsync(30 * SECOND);

    expect(listener.readPlayedSounds()).toEqual([
      '07:00:00.0 "Plank"',
      '07:00:01.0 ticking clock',
      '07:00:07.5 "Rest"',
    ]);
    actor.stop();
  });

  it('plays the list again from its first sound after a pause', async () => {
    const startSounds = [whistle, announcement, tickingClock];
    const { actor, listener } = await startAnnouncedRun(
      toWorkout([{ title: 'Plank', estimateSeconds: 60, startSounds }]),
      { Plank: 1.2 },
      { fileSeconds: { 'whistle-file': 1, 'ticking-clock-file': 6 } }
    );

    await vi.advanceTimersByTimeAsync(3 * SECOND);
    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    const playedDuring = listener.readPlayedSounds();
    actor.send({ type: 'resumed' });
    await vi.advanceTimersByTimeAsync(10 * SECOND);

    expect(playedDuring).toEqual([]);
    expect(listener.readPlayedSounds()).toEqual([
      '07:01:03.0 whistle',
      '07:01:04.0 "Plank"',
      '07:01:05.2 ticking clock',
    ]);
    actor.stop();
  });

  it('plays the list again in each loop of the step', async () => {
    const { actor, listener } = await startAnnouncedRun(
      toWorkout([
        { title: 'Plank', estimateSeconds: 10, loopCount: 2, startSounds: [whistle, announcement] },
      ]),
      { Plank: 1 },
      { fileSeconds: { 'whistle-file': 1 } }
    );

    await vi.advanceTimersByTimeAsync(15 * SECOND);

    expect(listener.readPlayedSounds()).toEqual([
      '07:00:00.0 whistle',
      '07:00:01.0 "Plank"',
      '07:00:10.0 whistle',
      '07:00:11.0 "Plank"',
    ]);
    actor.stop();
  });

  it('plays the list half a second after the name of the routine', async () => {
    const workout = toTaskWithSteps('Workout', [
      { title: 'Plank', estimateSeconds: 60, startSounds: [whistle, announcement] },
    ]);
    const { actor, listener } = await startAnnouncedRun(
      toRoutine('Morning', [workout]),
      { Morning: 1, Plank: 1 },
      { fileSeconds: { 'whistle-file': 0.8 } }
    );

    await vi.advanceTimersByTimeAsync(30 * SECOND);

    expect(listener.readPlayedSounds()).toEqual([
      '07:00:00.0 "Morning"',
      '07:00:01.5 whistle',
      '07:00:02.3 "Plank"',
    ]);
    actor.stop();
  });

  it('plays only the list of the next step when you press Done during a pause', async () => {
    const { actor, listener } = await startAnnouncedRun(
      toWorkout([
        { title: 'Plank', estimateSeconds: 60, startSounds: [announcement, tickingClock] },
        { title: 'Rest', estimateSeconds: 60, startSounds: [whistle] },
      ]),
      { Plank: 1 },
      { fileSeconds: { 'whistle-file': 0.8, 'ticking-clock-file': 6 } }
    );

    await vi.advanceTimersByTimeAsync(3 * SECOND);
    actor.send({ type: 'paused' });
    await vi.advanceTimersByTimeAsync(MINUTE);
    actor.send({ type: 'doneConfirmed' });
    actor.send({ type: 'resumed' });
    await vi.advanceTimersByTimeAsync(10 * SECOND);

    expect(listener.readPlayedSounds()).toEqual(['07:01:03.0 whistle']);
    actor.stop();
  });
});
