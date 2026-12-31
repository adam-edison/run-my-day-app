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

describe('the volume of the music when another track replaces the one that plays', () => {
  it('falls to silence, and then the next track rises under the voice', async () => {
    const file = new Blob(['a']);
    const { audio, client, sound } = startSound({ type: 'opened', file }, { volume: 0.5 });
    await vi.advanceTimersByTimeAsync(0);
    const firstAddress = audio.src;
    const next = { file: { folderId: 'music', path: 'calm.mp3' }, seconds: 63, volume: 0.5 };

    client.setLevel('lowered');
    sound.stop();
    client.start(next, () => undefined);
    await vi.advanceTimersByTimeAsync(60);
    const fadingOut = { address: audio.src, volume: audio.volume };
    await vi.advanceTimersByTimeAsync(40);
    const fadingIn = { address: audio.src, volume: audio.volume, place: audio.currentTime };
    await vi.advanceTimersByTimeAsync(500);
    const underTheVoice = audio.volume;
    client.setLevel('full');
    await vi.advanceTimersByTimeAsync(500);

    expect(fadingOut.address).toBe(firstAddress);
    expect(fadingOut.volume).toBeGreaterThan(0);
    expect(fadingOut.volume).toBeLessThan(0.5);
    expect(fadingIn.address).not.toBe(firstAddress);
    expect(fadingIn).toMatchObject({ volume: 0, place: 63 });
    expect(underTheVoice).toBeCloseTo(0.2);
    expect(audio.volume).toBeCloseTo(0.5);
  });

  it('is silent before the change, and then the next track starts without a wait', async () => {
    const file = new Blob(['a']);
    const { audio, client, sound } = startSound({ type: 'opened', file }, { volume: 0.5 });
    await vi.advanceTimersByTimeAsync(0);
    const firstAddress = audio.src;
    const next = { file: { folderId: 'music', path: 'calm.mp3' }, seconds: 63, volume: 0.5 };

    client.setLevel('silent');
    await vi.advanceTimersByTimeAsync(100);
    const beforeTheVoice = { address: audio.src, volume: audio.volume };
    sound.stop();
    client.setLevel('lowered');
    client.start(next, () => undefined);
    await vi.advanceTimersByTimeAsync(0);
    const atTheVoice = { address: audio.src, volume: audio.volume, place: audio.currentTime };
    await vi.advanceTimersByTimeAsync(500);

    expect(beforeTheVoice).toEqual({ address: firstAddress, volume: 0 });
    expect(atTheVoice.address).not.toBe(firstAddress);
    expect(atTheVoice).toMatchObject({ volume: 0, place: 63 });
    expect(audio.volume).toBeCloseTo(0.2);
  });

  it('is full at once for a track that follows the end of the one before', async () => {
    const file = new Blob(['a']);
    const { audio, client, sound } = startSound({ type: 'opened', file }, { volume: 0.5 });
    await vi.advanceTimersByTimeAsync(0);
    const next = { file: { folderId: 'music', path: 'calm.mp3' }, seconds: 0, volume: 0.5 };

    audio.end();
    sound.stop();
    client.start(next, () => undefined);
    await vi.advanceTimersByTimeAsync(0);

    expect(audio.paused).toBe(false);
    expect(audio.volume).toBe(0.5);
  });
});
