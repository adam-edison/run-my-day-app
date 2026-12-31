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
const vibration: StartSound = { id: 'vibration', type: 'vibration' };
const whistle: StartSound = { id: 'whistle', type: 'ownSound', ownSoundId: 'whistle-file' };
const tickingClock: StartSound = {
  id: 'ticking clock',
  type: 'ownSound',
  ownSoundId: 'ticking-clock-file',
};
const doorChime: StartSound = {
  id: 'door chime',
  type: 'track',
  track: {
    title: 'Door Chime',
    artist: null,
    album: null,
    lengthInSeconds: 12,
    fileName: 'door-chime.mp3',
  },
};

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the list that a step plays when it starts', () => {
  it('plays the whistle, "Plank", and the ticking clock of the step "Plank", each when the one before it ends', async () => {
    const startSounds = [whistle, announcement, tickingClock];
    const { actor, listener } = await startAnnouncedRun(
      toWorkout([{ title: 'Plank', estimateSeconds: 60, startSounds }]),
      { Plank: 1.3 },
      { fileSeconds: { 'whistle-file': 0.8, 'ticking-clock-file': 6 } }
    );

    await vi.advanceTimersByTimeAsync(30 * SECOND);

    expect(listener.readPlayedSounds()).toEqual([
      '07:00:00.0 whistle',
      '07:00:00.8 "Plank"',
      '07:00:02.1 ticking clock',
    ]);
    actor.stop();
  });

  it('skips a sound without a file on this device, and plays the next one at once', async () => {
    const startSounds = [whistle, announcement, doorChime, tickingClock];
    const { actor, listener } = await startAnnouncedRun(
      toWorkout([{ title: 'Plank', estimateSeconds: 60, startSounds }]),
      { Plank: 1.3 },
      { fileSeconds: { 'ticking-clock-file': 6 } }
    );

    await vi.advanceTimersByTimeAsync(30 * SECOND);

    expect(listener.readPlayedSounds()).toEqual(['07:00:00.0 "Plank"', '07:00:01.3 ticking clock']);
    actor.stop();
  });

  it('plays the default sound in place of the announcement when its speech comes after the list started', async () => {
    const startSounds = [whistle, announcement, tickingClock];
    const { actor, listener } = await startAnnouncedRun(
      toWorkout([{ title: 'Plank', estimateSeconds: 60, startSounds }]),
      {},
      { fileSeconds: { 'whistle-file': 0.8, 'ticking-clock-file': 6 } }
    );

    await vi.advanceTimersByTimeAsync(500);
    listener.addSpeech('Plank', 1.3);
    await vi.advanceTimersByTimeAsync(30 * SECOND);

    expect(listener.readPlayedSounds()).toEqual([
      '07:00:00.0 whistle',
      '07:00:00.8 default',
      '07:00:01.8 ticking clock',
    ]);
    actor.stop();
  });

  it('buzzes for half a second on a device that can vibrate, and skips the vibration on another one', async () => {
    const workout = toWorkout([
      { title: 'Plank', estimateSeconds: 60, startSounds: [vibration, announcement] },
    ]);
    const phone = await startAnnouncedRun(workout, { Plank: 1 }, { canVibrate: true });
    const laptop = await startAnnouncedRun(workout, { Plank: 1 }, { canVibrate: false });

    await vi.advanceTimersByTimeAsync(30 * SECOND);

    expect(phone.listener.readPlayedSounds()).toEqual([
      '07:00:00.0 vibration',
      '07:00:00.5 "Plank"',
    ]);
    expect(laptop.listener.readPlayedSounds()).toEqual(['07:00:00.0 "Plank"']);
    phone.actor.stop();
    laptop.actor.stop();
  });

  it('plays built-in sounds without the announcement after you removed it', async () => {
    const startSounds: StartSound[] = [
      { id: 'first', type: 'builtInSound', name: 'phone' },
      { id: 'second', type: 'builtInSound', name: 'toast' },
    ];
    const { actor, listener } = await startAnnouncedRun(
      toWorkout([{ title: 'Plank', estimateSeconds: 60, startSounds }]),
      { Plank: 1 }
    );

    await vi.advanceTimersByTimeAsync(30 * SECOND);

    expect(listener.readPlayedSounds()).toEqual(['07:00:00.0 phone', '07:00:00.3 toast']);
    actor.stop();
  });

  it('plays nothing for an empty list, and nothing while the announcement of the start is off', async () => {
    const { actor, listener } = await startAnnouncedRun(
      toWorkout([
        { title: 'Plank', estimateSeconds: 10, startSounds: [] },
        { title: 'Rest', estimateSeconds: 60, startSounds: [vibration], announcesStart: false },
      ]),
      { Plank: 1, Rest: 1 },
      { canVibrate: true }
    );

    await vi.advanceTimersByTimeAsync(30 * SECOND);

    expect(listener.readPlayedSounds()).toEqual([]);
    actor.stop();
  });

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
});
