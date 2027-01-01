import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startSound } from '../../_fixtures/music-player/started-sound';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the volume of the music while the app speaks', () => {
  it('falls to 40% of its volume at once, and rises again in half a second', async () => {
    const file = new Blob(['green hour']);
    const { audio, client } = startSound({ type: 'opened', file }, { volume: 0.5 });
    await vi.advanceTimersByTimeAsync(0);

    client.setLevel('lowered');
    await vi.advanceTimersByTimeAsync(100);
    const whileSpeaking = audio.volume;
    client.setLevel('full');
    await vi.advanceTimersByTimeAsync(240);
    const halfway = audio.volume;
    await vi.advanceTimersByTimeAsync(260);

    expect(whileSpeaking).toBeCloseTo(0.2);
    expect(halfway).toBeGreaterThan(0.3);
    expect(halfway).toBeLessThan(0.4);
    expect(audio.volume).toBeCloseTo(0.5);
  });

  it('rises from silence to 40% for a track that starts while the app speaks', async () => {
    const file = new Blob(['green hour']);
    const { audio, client } = startSound({ type: 'opened', file }, { volume: 0.5 });
    client.setLevel('lowered');

    await vi.advanceTimersByTimeAsync(0);
    const atFirst = audio.volume;
    await vi.advanceTimersByTimeAsync(500);

    expect(audio.paused).toBe(false);
    expect(atFirst).toBe(0);
    expect(audio.volume).toBeCloseTo(0.2);
  });
});

describe('the music when another track replaces the one that plays', () => {
  it('fades the old track to silence while the next one rises under the voice', async () => {
    const file = new Blob(['a']);
    const { audio, next, client, sound } = startSound({ type: 'opened', file }, { volume: 0.5 });
    await vi.advanceTimersByTimeAsync(0);
    const request = { file: { folderId: 'music', path: 'calm.mp3' }, seconds: 63, volume: 0.5 };

    client.setLevel('lowered');
    sound.stop();
    client.start(request, () => undefined);
    await vi.advanceTimersByTimeAsync(30);
    const fadingOut = { isPaused: audio.paused, volume: audio.volume };
    const place = next.currentTime;
    await vi.advanceTimersByTimeAsync(20);
    const afterFade = { isPaused: audio.paused, address: audio.src };
    await vi.advanceTimersByTimeAsync(500);
    const underTheVoice = next.volume;
    client.setLevel('full');
    await vi.advanceTimersByTimeAsync(500);

    expect(fadingOut.isPaused).toBe(false);
    expect(fadingOut.volume).toBeGreaterThan(0);
    expect(fadingOut.volume).toBeLessThan(0.5);
    expect(place).toBe(63);
    expect(afterFade).toEqual({ isPaused: true, address: '' });
    expect(underTheVoice).toBeCloseTo(0.2);
    expect(next.volume).toBeCloseTo(0.5);
  });

  it('keeps the old track on without a sound until the next one plays', async () => {
    const file = new Blob(['a']);
    const { audio, next, client, sound } = startSound({ type: 'opened', file }, { volume: 0.5 });
    await vi.advanceTimersByTimeAsync(0);
    const request = { file: { folderId: 'music', path: 'calm.mp3' }, seconds: 63, volume: 0.5 };

    client.setLevel('silent');
    await vi.advanceTimersByTimeAsync(100);
    sound.stop();
    await vi.advanceTimersByTimeAsync(200);
    const beforeTheNext = { isPaused: audio.paused, volume: audio.volume };
    client.setLevel('lowered');
    client.start(request, () => undefined);
    await vi.advanceTimersByTimeAsync(0);
    const atTheNext = { isOldPaused: audio.paused, isPaused: next.paused, volume: next.volume };
    await vi.advanceTimersByTimeAsync(500);

    expect(beforeTheNext).toEqual({ isPaused: false, volume: 0 });
    expect(atTheNext).toEqual({ isOldPaused: true, isPaused: false, volume: 0 });
    expect(next.volume).toBeCloseTo(0.2);
  });

  it('stops the old track after 5 seconds when no other track plays', async () => {
    const file = new Blob(['a']);
    const { audio, sound } = startSound({ type: 'opened', file });
    await vi.advanceTimersByTimeAsync(0);

    sound.stop();
    await vi.advanceTimersByTimeAsync(4900);
    const isPausedBefore = audio.paused;
    await vi.advanceTimersByTimeAsync(100);

    expect(isPausedBefore).toBe(false);
    expect(audio.paused).toBe(true);
  });

  it('plays the third track when you skip the second one before it starts', async () => {
    const file = new Blob(['a']);
    const { audio, next, client, sound } = startSound({ type: 'opened', file }, { volume: 0.5 });
    await vi.advanceTimersByTimeAsync(0);
    const second = { file: { folderId: 'music', path: 'calm.mp3' }, seconds: 5, volume: 0.5 };
    const third = { file: { folderId: 'music', path: 'rock.mp3' }, seconds: 63, volume: 0.5 };

    sound.stop();
    const skipped = client.start(second, () => undefined);
    skipped.stop();
    client.start(third, () => undefined);
    await vi.advanceTimersByTimeAsync(600);

    expect(next.paused).toBe(true);
    expect(audio.paused).toBe(false);
    expect(audio.currentTime).toBe(63);
    expect(audio.volume).toBeCloseTo(0.5);
  });

  it('is full at once for a track that follows the end of the one before', async () => {
    const file = new Blob(['a']);
    const { audio, next, client, sound } = startSound({ type: 'opened', file }, { volume: 0.5 });
    await vi.advanceTimersByTimeAsync(0);
    const request = { file: { folderId: 'music', path: 'calm.mp3' }, seconds: 0, volume: 0.5 };

    audio.end();
    sound.stop();
    client.start(request, () => undefined);
    await vi.advanceTimersByTimeAsync(0);

    expect(next.paused).toBe(false);
    expect(next.volume).toBe(0.5);
  });
});

describe('the sound stream of the page', () => {
  it('carries both music players, and opens only once', async () => {
    const file = new Blob(['a']);
    const opened = startSound({ type: 'opened', file });
    await vi.advanceTimersByTimeAsync(0);
    const request = { file: { folderId: 'music', path: 'calm.mp3' }, seconds: 0, volume: 0.5 };

    opened.sound.stop();
    opened.client.start(request, () => undefined);
    await vi.advanceTimersByTimeAsync(100);

    expect(opened.readContexts()).toHaveLength(1);
    expect(opened.readContexts()[0]?.connected).toEqual([opened.audio, opened.next]);
  });
});
