import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toSecondsAfterVoice } from '../../src/music-player/music-player';
import { toMusicMoment, toRewindMilliseconds } from '../../src/run-music/run-music';
import { startAnnouncedRun, toTaskWithSteps } from '../_fixtures/announcement/announced-run';
import { readRewind, readVoice } from '../_fixtures/announcement/music-voice';
import { toQueues } from '../_fixtures/announcement/played-queues';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import { BackgroundListener } from '../_fixtures/announcement/background-listener';
import { startRoutine } from '../_fixtures/routine-run/background-run';
import { openMusicRun, toMusicRoutine, toMusicTask } from '../_fixtures/run-music/music-run';

const noMusicChange = { musicChangesAt: Number.POSITIVE_INFINITY };

const silentEnds = { announcesStart: false, announcesEnd: false };

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(Date.parse('2026-12-16T09:00:00.000Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('"Rock" at 1:20.0 while the app speaks for 2.5 seconds', () => {
  it.each([
    { announcementMusic: 'pause' as const, rewindsMusic: false, level: 0, goesOnFrom: 80 },
    { announcementMusic: 'pause' as const, rewindsMusic: true, level: 0, goesOnFrom: 77.5 },
    { announcementMusic: 'lower' as const, rewindsMusic: false, level: 40, goesOnFrom: 82.5 },
    { announcementMusic: 'lower' as const, rewindsMusic: true, level: 40, goesOnFrom: 80 },
  ])(
    'goes on from second $goesOnFrom with $announcementMusic and rewind $rewindsMusic',
    ({ announcementMusic, rewindsMusic, level, goesOnFrom }) => {
      const settings = { announcementMusic, rewindsMusic, loweredMusicPercent: 40 };
      const play = { sound: 'speech' as const, startsAt: 80_000, endsAt: 82_500 };
      const input = { queues: toQueues([play], settings), ...noMusicChange };

      const during = toMusicMoment(input, 80_000);
      const after = toMusicMoment(input, 82_500);
      const rewind = toRewindMilliseconds(during.voice!, { queues: input.queues, now: 82_500 });
      const stoppedAt = announcementMusic === 'pause' ? 80 : 82.5;

      expect(during.levelPercent).toBe(level);
      expect(after.levelPercent).toBe(100);
      expect(toSecondsAfterVoice({ stoppedAt, earliest: 0 }, rewind / 1000)).toBe(goesOnFrom);
    }
  );
});

describe('the level of the music while the app speaks', () => {
  it.each([0, 25, 100])('is %i% when the routine is set to it', percent => {
    const play = { sound: 'speech' as const, startsAt: 1000, endsAt: 2000 };
    const queues = toQueues([play], { loweredMusicPercent: percent });

    expect(toMusicMoment({ queues, ...noMusicChange }, 1000).levelPercent).toBe(percent);
  });

  it('comes back between two announcements that lower it half a second apart', () => {
    const queues = toQueues([
      { sound: 'speech', startsAt: 1000, endsAt: 2000 },
      { sound: 'speech', startsAt: 2500, endsAt: 3000 },
    ]);
    const input = { queues, ...noMusicChange };

    const levels = [1000, 2000, 2425, 3000].map(at => toMusicMoment(input, at).levelPercent);

    expect(levels).toEqual([40, 100, 40, 100]);
  });
});

describe('the rewind after an announcement', () => {
  it('is the length of each of two announcements in a row', () => {
    const queues = toQueues(
      [
        { sound: 'speech', startsAt: 1000, endsAt: 2000 },
        { sound: 'speech', startsAt: 2500, endsAt: 5500 },
      ],
      { rewindsMusic: true }
    );
    const input = { queues, ...noMusicChange };
    const first = toMusicMoment(input, 1000).voice!;
    const second = toMusicMoment(input, 2500).voice!;

    expect(toRewindMilliseconds(first, { queues, now: 2000 })).toBe(1000);
    expect(toRewindMilliseconds(second, { queues, now: 5500 })).toBe(3000);
  });

  it('never goes before the beginning of the track', () => {
    expect(toSecondsAfterVoice({ stoppedAt: 1, earliest: 0 }, 3)).toBe(0);
  });

  it('adds both parts together when you pause the run while the app speaks', async () => {
    const stretch = toTaskWithSteps('Stretch', [{ title: 'Plank', estimateSeconds: 60 }]);
    const workout = { ...toRoutine('Workout', [stretch]), ...silentEnds, rewindsMusic: true };
    const { actor, listener } = await startAnnouncedRun(workout, { Plank: 3 });
    const first = readVoice(listener);

    await vi.advanceTimersByTimeAsync(1000);
    actor.send({ type: 'paused' });
    const atPause = readRewind(listener, first);
    const whilePaused = readVoice(listener);
    await vi.advanceTimersByTimeAsync(10_000);
    actor.send({ type: 'resumed' });
    const again = readVoice(listener);
    await vi.advanceTimersByTimeAsync(3000);
    const after = readRewind(listener, again);

    expect(atPause).toBe(0);
    expect(whilePaused).toBeNull();
    expect(after).toBe(4000);
  });

  it('counts the first part once when you start another routine while the app speaks', async () => {
    const vacuum = toMusicTask('Vacuum', [['Vacuum', 20]]);
    const squats = toMusicTask('Squats', [['Squats', 20]]);
    const housework = toMusicRoutine('Housework', 'Calm', [vacuum]);
    const workout = toMusicRoutine('Workout', 'What is already playing', [squats]);
    const actor = await openMusicRun([
      { ...housework, ...silentEnds, rewindsMusic: true },
      { ...workout, ...silentEnds },
    ]);
    const listener = new BackgroundListener(actor);
    await startRoutine(actor, 'Housework');
    await vi.advanceTimersByTimeAsync(400);
    const first = readVoice(listener);

    await startRoutine(actor, 'Workout');
    const atStart = readRewind(listener, first);
    await vi.advanceTimersByTimeAsync(5000);
    actor.send({ type: 'stopConfirmed' });
    actor.send({ type: 'resumed' });
    await vi.advanceTimersByTimeAsync(400);
    const again = readVoice(listener);
    await vi.advanceTimersByTimeAsync(2000);

    expect(again?.key).toBe(first?.key);
    expect(atStart).toBe(0);
    expect(readRewind(listener, again)).toBe(1400);
  });

  it('is the part that the app said when you stop the run while the app speaks', () => {
    const play = { sound: 'speech' as const, startsAt: 1000, endsAt: 4000 };
    const queues = toQueues([play], { rewindsMusic: true });
    const voice = toMusicMoment({ queues, ...noMusicChange }, 1000).voice!;

    expect(toRewindMilliseconds(voice, { queues, now: 2500 })).toBe(1500);
  });
});
