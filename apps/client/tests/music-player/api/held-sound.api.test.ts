import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startSound } from '../../_fixtures/music-player/started-sound';

const file = new Blob(['rock']);

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a track that pauses while the app speaks', () => {
  it('plays on without a sound, and then goes on from where it stopped', async () => {
    const { audio, client, sound, reports } = startSound({ type: 'opened', file });
    await vi.advanceTimersByTimeAsync(0);
    audio.currentTime = 80;

    sound.send({ type: 'hold' });
    client.setLevel(0);
    await vi.advanceTimersByTimeAsync(100);
    audio.playTo(82.5);
    const during = { isPaused: audio.paused, volume: audio.volume };
    sound.send({ type: 'release', rewindSeconds: 0 });
    client.setLevel(100);
    await vi.advanceTimersByTimeAsync(500);

    expect(during).toEqual({ isPaused: false, volume: 0 });
    expect(reports).toEqual([{ type: 'soundPlaying' }, { type: 'soundMoved', seconds: 80 }]);
    expect(audio.currentTime).toBe(80);
    expect(audio.volume).toBe(1);
  });

  it('goes on earlier by the time that the app spoke, with the rewind on', async () => {
    const { audio, sound } = startSound({ type: 'opened', file });
    await vi.advanceTimersByTimeAsync(0);
    audio.currentTime = 80;

    sound.send({ type: 'hold' });
    audio.playTo(82.5);
    sound.send({ type: 'release', rewindSeconds: 2.5 });

    expect(audio.currentTime).toBe(77.5);
  });

  it('starts again from its beginning when it played for less time than the rewind', async () => {
    const { audio, sound } = startSound({ type: 'opened', file });
    await vi.advanceTimersByTimeAsync(0);
    audio.currentTime = 1;

    sound.send({ type: 'hold' });
    sound.send({ type: 'release', rewindSeconds: 3 });

    expect(audio.currentTime).toBe(0);
  });

  it('plays its own end after the voice when it ended without a sound', async () => {
    const { audio, sound, reports } = startSound({ type: 'opened', file });
    await vi.advanceTimersByTimeAsync(0);
    audio.currentTime = 179;

    sound.send({ type: 'hold' });
    audio.currentTime = 180;
    audio.end();
    const reportedDuring = reports.at(-1);
    sound.send({ type: 'release', rewindSeconds: 0 });

    expect(reportedDuring).toEqual({ type: 'soundMoved', seconds: 179 });
    expect(audio.currentTime).toBe(179);
    expect(audio.paused).toBe(false);
  });

  it('stays at its place when you pause the run during the voice', async () => {
    const { audio, sound } = startSound({ type: 'opened', file });
    await vi.advanceTimersByTimeAsync(0);
    audio.currentTime = 80;

    sound.send({ type: 'hold' });
    audio.playTo(81);
    sound.send({ type: 'release', rewindSeconds: 0 });
    sound.send({ type: 'pause' });
    const whilePaused = { isPaused: audio.paused, place: audio.currentTime };
    sound.send({ type: 'resume' });
    sound.send({ type: 'hold' });
    audio.playTo(83);
    sound.send({ type: 'release', rewindSeconds: 4 });

    expect(whilePaused).toEqual({ isPaused: true, place: 80 });
    expect(audio.currentTime).toBe(76);
  });

  it('starts from its own place after the voice, without a rewind, when a step begins it', async () => {
    const { audio, sound } = startSound({ type: 'opened', file }, { seconds: 80 });

    sound.send({ type: 'hold' });
    await vi.advanceTimersByTimeAsync(0);
    audio.playTo(83);
    sound.send({ type: 'release', rewindSeconds: 3 });

    expect(audio.currentTime).toBe(80);
  });
});

describe('a track that plays more quietly while the app speaks', () => {
  it('goes back by the time that the app spoke, with the rewind on', async () => {
    const { audio, sound } = startSound({ type: 'opened', file });
    await vi.advanceTimersByTimeAsync(0);
    audio.playTo(82.5);

    sound.send({ type: 'release', rewindSeconds: 2.5 });

    expect(audio.currentTime).toBe(80);
  });

  it('starts again from its beginning when it began during the voice', async () => {
    const { audio, sound } = startSound({ type: 'opened', file });
    await vi.advanceTimersByTimeAsync(0);
    audio.playTo(1);

    sound.send({ type: 'release', rewindSeconds: 3 });

    expect(audio.currentTime).toBe(0);
  });

  it.each([
    { percent: 0, volume: 0 },
    { percent: 25, volume: 0.25 },
    { percent: 100, volume: 1 },
  ])('has $percent% of its volume, and plays on', async ({ percent, volume }) => {
    const { audio, client } = startSound({ type: 'opened', file });
    await vi.advanceTimersByTimeAsync(0);

    client.setLevel(percent);
    await vi.advanceTimersByTimeAsync(100);

    expect(audio.volume).toBeCloseTo(volume);
    expect(audio.paused).toBe(false);
  });
});
