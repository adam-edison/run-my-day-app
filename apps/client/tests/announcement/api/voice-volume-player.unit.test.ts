import { describe, expect, it, vi } from 'vitest';

import type { TestSentence } from '../../../src/announcement/default-sound.domain';
import { openPlayer, toDefault, toSpeech } from '../../_fixtures/announcement/player';

const testSentence: TestSentence = { type: 'testSentence', address: '/sounds/voice-volume.wav' };

describe('the volume of the voice in the announcement player', () => {
  it('plays speech at 50%, and the default sound at its own 100%', async () => {
    const { player, readPlayed } = openPlayer({ Dishes: 1 });
    player.changeVolumes({ voice: 50, defaultSound: 100 });

    player.follow({
      sounds: [toDefault('Cleaning', 0, 0.5), toSpeech('Dishes', 5, 6)],
      nextTexts: [],
      isRunGoing: true,
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual([
      '07:00:00.000 /sounds/correct.wav',
      '07:00:05.000 Dishes at 50%',
    ]);
  });

  it('plays speech at 0% without a sound', async () => {
    const { player, readPlayed } = openPlayer({ Dishes: 1 });
    player.changeVolumes({ voice: 0, defaultSound: 100 });

    player.follow({ sounds: [toSpeech('Dishes', 0, 1)], nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual(['07:00:00.000 Dishes at 0%']);
  });

  it('changes the volume in the middle of an announcement, and does not start it again', async () => {
    const { player, readContext, readPlayed } = openPlayer({ 'Put the weights down': 3 });
    const sounds = [toSpeech('Put the weights down', 0, 3)];
    player.follow({ sounds, nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(1000);

    player.changeVolumes({ voice: 40, defaultSound: 100 });
    await vi.advanceTimersByTimeAsync(1000);

    expect(readContext()?.outputs.map(({ gain }) => gain.value)).toEqual([0.4, 1]);
    expect(readPlayed()).toEqual(['07:00:00.000 Put the weights down']);
  });

  it('changes the volume of an announcement that already waits, and says it on time', async () => {
    const { player, readContext, readPlayed } = openPlayer({ Dishes: 1 });
    player.follow({ sounds: [toSpeech('Dishes', 5, 6)], nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(4000);

    player.changeVolumes({ voice: 20, defaultSound: 100 });
    await vi.advanceTimersByTimeAsync(2000);

    expect(readContext()?.outputs.map(({ gain }) => gain.value)).toEqual([0.2, 1]);
    expect(readPlayed()).toEqual(['07:00:05.000 Dishes']);
  });

  it('plays the test sentence at the volume of the voice, without a run', async () => {
    const { player, readPlayed } = openPlayer({});
    player.changeVolumes({ voice: 30, defaultSound: 80 });

    player.tryOut(testSentence);
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual(['07:00:00.000 /sounds/voice-volume.wav at 30%']);
  });

  it('plays the test sentence half a second after the announcement that plays', async () => {
    const { player, readPlayed } = openPlayer({ Dishes: 3 });
    player.follow({ sounds: [toSpeech('Dishes', 0, 3)], nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(1000);

    player.tryOut(testSentence);
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual(['07:00:00.000 Dishes', '07:00:03.500 /sounds/voice-volume.wav']);
  });

  it('starts the test sentence again when you press the play button twice', async () => {
    const { player, readPlayed } = openPlayer({});
    player.tryOut(testSentence);
    await vi.advanceTimersByTimeAsync(1000);

    player.tryOut(testSentence);
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual([
      '07:00:00.000 /sounds/voice-volume.wav',
      'stop /sounds/voice-volume.wav',
      '07:00:01.000 /sounds/voice-volume.wav',
    ]);
  });

  it('stops a default sound that you try out when you play the test sentence', async () => {
    const { player, readPlayed } = openPlayer({});
    player.changeVolumes({ voice: 60, defaultSound: 100 });
    player.tryOut({ type: 'app', address: '/sounds/magic.wav', milliseconds: 4000 });
    await vi.advanceTimersByTimeAsync(1000);

    player.tryOut(testSentence);
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual([
      '07:00:00.000 /sounds/magic.wav',
      'stop /sounds/magic.wav',
      '07:00:01.000 /sounds/voice-volume.wav at 60%',
    ]);
  });
});
