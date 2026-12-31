import { describe, expect, it, vi } from 'vitest';

import type { ChosenSound } from '../../../src/announcement/default-sound.domain';
import { openPlayer, toDefault, toSpeech } from '../../_fixtures/announcement/player';

const toast: ChosenSound = { type: 'app', address: '/sounds/toast.wav', milliseconds: 1000 };
const magic: ChosenSound = { type: 'app', address: '/sounds/magic.wav', milliseconds: 4000 };
const doorbell: ChosenSound = { type: 'own', id: 'doorbell', milliseconds: 6000 };

describe('the default sound of the announcement player', () => {
  it('plays the picked sound at 40% when the voice is unavailable, and speech at full volume', async () => {
    const { player, readPlayed } = openPlayer({ Dishes: 1 });
    player.changeDefaultSound(toast);
    player.changeVolumes({ voice: 100, defaultSound: 40 });

    player.follow({
      sounds: [toDefault('Cleaning', 0, 1), toSpeech('Dishes', 5, 6)],
      nextTexts: [],
      isRunGoing: true,
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual(['07:00:00.000 /sounds/toast.wav at 40%', '07:00:05.000 Dishes']);
  });

  it('plays the sound file of the device', async () => {
    const { player, readPlayed } = openPlayer({});
    player.changeDefaultSound(doorbell);

    player.follow({ sounds: [toDefault('Dishes', 0, 6)], nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual(['07:00:00.000 doorbell']);
  });

  it('plays a sound that you pick during a run the next time', async () => {
    const { player, readPlayed } = openPlayer({});
    const sounds = [toDefault('Cleaning', 0, 0.5), toDefault('Dishes', 60, 60.5)];
    player.follow({ sounds, nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(10_000);

    player.changeDefaultSound(toast);
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual([
      '07:00:00.000 /sounds/correct.wav',
      '07:01:00.000 /sounds/correct.wav',
      'stop /sounds/correct.wav',
      '07:01:00.000 /sounds/toast.wav',
    ]);
  });

  it('changes the volume of a sound that already waits', async () => {
    const { player, readContext, readPlayed } = openPlayer({});
    player.follow({ sounds: [toDefault('Dishes', 60, 60.5)], nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(0);

    player.changeVolumes({ voice: 100, defaultSound: 25 });

    expect(readContext()?.outputs.map(({ gain }) => gain.value)).toEqual([1, 0.25]);
    expect(readPlayed()).toEqual(['07:01:00.000 /sounds/correct.wav']);
  });

  it('plays a sound that you try out at the chosen volume, without a run', async () => {
    const { player, readPlayed } = openPlayer({});
    player.changeDefaultSound(toast);
    player.changeVolumes({ voice: 100, defaultSound: 50 });

    player.tryOut(magic);
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual(['07:00:00.000 /sounds/magic.wav at 50%']);
  });

  it('stops the sound that you try out when you try out another one', async () => {
    const { player, readPlayed } = openPlayer({});
    player.tryOut(magic);
    await vi.advanceTimersByTimeAsync(1000);

    player.tryOut(toast);
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual([
      '07:00:00.000 /sounds/magic.wav',
      'stop /sounds/magic.wav',
      '07:00:01.000 /sounds/toast.wav',
    ]);
  });

  it('starts a sound that you try out half a second after the announcement that plays', async () => {
    const { player, readPlayed } = openPlayer({ Dishes: 3 });
    player.follow({ sounds: [toSpeech('Dishes', 0, 3)], nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(1000);

    player.tryOut(toast);
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual(['07:00:00.000 Dishes', '07:00:03.500 /sounds/toast.wav']);
  });

  it('says an announcement that falls due during the sound half a second after it', async () => {
    const { player, readPlayed } = openPlayer({ Dishes: 1 });
    player.follow({ sounds: [toSpeech('Dishes', 2, 3)], nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(0);

    player.tryOut(magic);
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual([
      '07:00:02.000 Dishes',
      'stop Dishes',
      '07:00:00.000 /sounds/magic.wav',
      '07:00:04.500 Dishes',
    ]);
  });

  it('still says a waiting announcement after you try out three sounds in a row', async () => {
    const { player, readPlayed } = openPlayer({ Dishes: 1 });
    player.follow({ sounds: [toSpeech('Dishes', 1, 2)], nextTexts: [], isRunGoing: true });
    player.tryOut(magic);
    await vi.advanceTimersByTimeAsync(3500);
    player.tryOut(magic);
    await vi.advanceTimersByTimeAsync(3500);

    player.tryOut(magic);
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed().at(-1)).toBe('07:00:11.500 Dishes');
  });

  it('leaves out an announcement whose moment passed while a call interrupted the sound that you try out', async () => {
    const { player, readPlayed, readContext } = openPlayer({ Dishes: 1 });
    player.follow({ sounds: [toSpeech('Dishes', 60, 61)], nextTexts: [], isRunGoing: true });
    player.tryOut(magic);
    await vi.advanceTimersByTimeAsync(1000);

    readContext()!.stalledSeconds = 600;
    vi.setSystemTime(new Date('2026-12-16T07:10:01.000Z'));
    await vi.advanceTimersByTimeAsync(10_000);

    expect(readPlayed().at(-1)).toBe('stop Dishes');
  });

  it('still says a waiting announcement when you pick another sound right after a sound of 6 seconds', async () => {
    const { player, readPlayed } = openPlayer({ Dishes: 1 });
    player.follow({ sounds: [toSpeech('Dishes', 0.2, 1.2)], nextTexts: [], isRunGoing: true });
    player.tryOut(doorbell);
    await vi.advanceTimersByTimeAsync(6200);

    player.changeDefaultSound(toast);
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed().at(-1)).toBe('07:00:06.500 Dishes');
  });

  it('lets the audio rest after a tried sound ends on a hidden page', async () => {
    const { player, readContext, showPage } = openPlayer({});
    player.tryOut(toast);
    await vi.advanceTimersByTimeAsync(0);

    showPage('hidden');
    const stateDuringSound = readContext()?.state;
    await vi.advanceTimersByTimeAsync(2000);

    expect([stateDuringSound, readContext()?.state]).toEqual(['running', 'suspended']);
  });
});
