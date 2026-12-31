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

    client.setLowered(true);
    await vi.advanceTimersByTimeAsync(100);
    const whileSpeaking = audio.volume;
    client.setLowered(false);
    await vi.advanceTimersByTimeAsync(240);
    const halfway = audio.volume;
    await vi.advanceTimersByTimeAsync(260);

    expect(whileSpeaking).toBeCloseTo(0.2);
    expect(halfway).toBeGreaterThan(0.3);
    expect(halfway).toBeLessThan(0.4);
    expect(audio.volume).toBeCloseTo(0.5);
  });

  it('is low from the start for a track that starts while the app speaks', async () => {
    const file = new Blob(['green hour']);
    const { audio, client } = startSound({ type: 'opened', file }, { volume: 0.5 });
    client.setLowered(true);

    await vi.advanceTimersByTimeAsync(0);

    expect(audio.paused).toBe(false);
    expect(audio.volume).toBeCloseTo(0.2);
  });
});
