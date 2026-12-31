import { describe, expect, it, vi } from 'vitest';

import { openPlayer, toList, toSpeech } from '../../_fixtures/announcement/player';

const whistleId = 'c1b2c3d4-0000-4000-8000-000000000001';
const whistle = { id: 'item-1', type: 'ownSound' as const, ownSoundId: whistleId };
const chime = { id: 'item-2', type: 'builtInSound' as const, name: 'chime' as const };
const vibration = { id: 'item-3', type: 'vibration' as const };
const song = {
  id: 'item-4',
  type: 'track' as const,
  track: { title: 'Song', artist: null, album: null, lengthInSeconds: 200, fileName: 'song.mp3' },
};
const speech = { type: 'speech' as const, text: 'Stretch' };

describe('the list of a step in the browser', () => {
  it('plays each item right after the one before it, and the next announcement half a second later', async () => {
    const { player, readPlayed } = openPlayer({ Stretch: 2, Squat: 1 }, 0, { [whistleId]: 3 });

    player.follow({
      sounds: [
        ...toList([
          [whistle, 0, 3],
          [speech, 3, 5],
          [chime, 5, 6],
        ]),
        toSpeech('Squat', 6, 7),
      ],
      nextTexts: [],
      isRunGoing: true,
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual([
      `07:00:00.000 file ${whistleId}`,
      '07:00:03.000 Stretch',
      '07:00:05.000 /sounds/chime.wav',
      '07:00:06.500 Squat',
    ]);
  });

  it('passes over a sound without a file, and plays the items after it earlier', async () => {
    const { player, readPlayed } = openPlayer({ Stretch: 2 });

    player.follow({
      sounds: toList([
        [whistle, 0, 3],
        [song, 3, 9],
        [speech, 9, 11],
      ]),
      nextTexts: [],
      isRunGoing: true,
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual(['07:00:00.000 Stretch']);
  });

  it('plays the default sound in the place of speech that is not ready, and keeps the other items', async () => {
    const { player, readPlayed } = openPlayer({}, 0, { [whistleId]: 1 });

    player.follow({
      sounds: toList([
        [whistle, 0, 1],
        [speech, 1, 2],
        [chime, 2, 3],
      ]),
      nextTexts: [],
      isRunGoing: true,
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual([
      `07:00:00.000 file ${whistleId}`,
      '07:00:01.000 /sounds/correct.wav',
      '07:00:01.500 /sounds/chime.wav',
    ]);
  });

  it('buzzes for 0.4 seconds, and starts the next item half a second after the start of the buzz', async () => {
    const { player, readPlayed } = openPlayer({ Stretch: 2 });
    const vibrate = vi.fn();
    vi.stubGlobal('navigator', { userAgent: 'Android', vibrate });

    player.follow({
      sounds: toList([
        [chime, 0, 1],
        [vibration, 1, 1.5],
        [speech, 1.5, 3.5],
      ]),
      nextTexts: [],
      isRunGoing: true,
    });
    await vi.advanceTimersByTimeAsync(999);
    const callsBefore = vibrate.mock.calls.length;
    await vi.advanceTimersByTimeAsync(1);

    expect(callsBefore).toBe(0);
    expect(vibrate.mock.calls).toEqual([[400]]);
    expect(readPlayed()).toEqual([
      '07:00:00.000 /sounds/chime.wav',
      '07:00:01.000 still',
      '07:00:01.500 Stretch',
    ]);
  });

  it('does not buzz when the run stops before the vibration', async () => {
    const { player } = openPlayer({});
    const vibrate = vi.fn();
    vi.stubGlobal('navigator', { userAgent: 'Android', vibrate });
    const sounds = toList([
      [chime, 0, 1],
      [vibration, 1, 1.5],
    ]);

    player.follow({ sounds, nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(500);
    player.follow({ sounds: [], nextTexts: [], isRunGoing: false });
    await vi.advanceTimersByTimeAsync(2000);

    expect(vibrate).not.toHaveBeenCalled();
  });

  it('plays the sounds of a list at full loudness while the voice and the default sound are quieter', async () => {
    const { player, readPlayed } = openPlayer({ Stretch: 1 });
    player.changeVolumes({ voice: 50, defaultSound: 40 });

    player.follow({
      sounds: toList([
        [chime, 0, 1],
        [speech, 1, 2],
        [{ type: 'speech', text: 'No file' }, 2, 2.5],
      ]),
      nextTexts: [],
      isRunGoing: true,
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual([
      '07:00:00.000 /sounds/chime.wav',
      '07:00:01.000 Stretch at 50%',
      '07:00:02.000 /sounds/correct.wav at 40%',
    ]);
  });

  it('plays the new file of a sound after you choose another file', async () => {
    const soundSeconds: Record<string, number> = { [whistleId]: 1 };
    const { player, readPlayed } = openPlayer({ Stretch: 1 }, 0, soundSeconds);

    player.tryOut(whistle);
    await vi.advanceTimersByTimeAsync(3000);
    soundSeconds[whistleId] = 2;
    player.reloadFiles();
    player.tryOut(whistle);
    await vi.advanceTimersByTimeAsync(0);
    player.follow({ sounds: [toSpeech('Stretch', 3, 4)], nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual([
      `07:00:00.000 file ${whistleId}`,
      `stop file ${whistleId}`,
      `07:00:03.000 file ${whistleId}`,
      '07:00:05.500 Stretch',
    ]);
  });
});
