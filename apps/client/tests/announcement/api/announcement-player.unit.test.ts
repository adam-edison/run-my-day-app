import { describe, expect, it, vi } from 'vitest';

import { openPlayer, toSpeech } from '../../_fixtures/announcement/player';

describe('announcement player in the browser', () => {
  it('puts a sentence on the audio clock up to 90 seconds ahead', async () => {
    const { player, readPlayed } = openPlayer({ Cleaning: 1, Dishes: 1 });

    player.follow({
      sounds: [toSpeech('Cleaning', 0, 1), toSpeech('Dishes', 600, 601)],
      nextTexts: [],
      isRunGoing: true,
    });
    await vi.advanceTimersByTimeAsync(509_000);
    const playedBefore = [...readPlayed()];
    await vi.advanceTimersByTimeAsync(1000);

    expect(playedBefore).toEqual(['07:00:00.000 Cleaning']);
    expect(readPlayed()).toEqual(['07:00:00.000 Cleaning', '07:10:00.000 Dishes']);
  });

  it('puts a waiting sentence back on time after the audio clock stood still', async () => {
    const { player, readPlayed, readContext } = openPlayer({ Dishes: 1 });
    player.follow({ sounds: [toSpeech('Dishes', 60, 61)], nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(500);

    readContext()!.stalledSeconds = 20;
    vi.setSystemTime(new Date('2026-12-16T07:00:20.500Z'));
    await vi.advanceTimersByTimeAsync(1000);

    expect(readPlayed()).toEqual(['07:01:00.000 Dishes', 'stop Dishes', '07:01:00.000 Dishes']);
  });

  it('leaves out a sentence whose moment passed while the audio clock stood still', async () => {
    const { player, readPlayed, readContext } = openPlayer({ Dishes: 1 });
    player.follow({ sounds: [toSpeech('Dishes', 60, 61)], nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(500);

    readContext()!.stalledSeconds = 600;
    vi.setSystemTime(new Date('2026-12-16T07:10:00.500Z'));
    await vi.advanceTimersByTimeAsync(1000);

    expect(readPlayed()).toEqual(['07:01:00.000 Dishes', 'stop Dishes']);
  });

  it('stops a sentence that leaves the plan, and moves one that gets another time', async () => {
    const { player, readPlayed } = openPlayer({ Cleaning: 1, Dishes: 1 });
    const sounds = [toSpeech('Cleaning', 0, 1), toSpeech('Dishes', 60, 61)];
    player.follow({ sounds, nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(500);

    player.follow({ sounds: [toSpeech('Dishes', 80, 81)], nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual([
      '07:00:00.000 Cleaning',
      '07:01:00.000 Dishes',
      'stop Cleaning',
      'stop Dishes',
      '07:01:20.000 Dishes',
    ]);
  });

  it('keeps a sentence as it is when its time changes by less than 20 milliseconds', async () => {
    const { player, readPlayed } = openPlayer({ Dishes: 1 });
    player.follow({ sounds: [toSpeech('Dishes', 60, 61)], nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(0);

    player.follow({
      sounds: [toSpeech('Dishes', 60.015, 61.015)],
      nextTexts: [],
      isRunGoing: true,
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual(['07:01:00.000 Dishes']);
  });

  it('starts a sentence that is 0.3 seconds late at once, and the next one half a second after its end', async () => {
    const { player, readPlayed } = openPlayer({ Cleaning: 1, Dishes: 1 });
    vi.setSystemTime(new Date('2026-12-16T07:00:00.300Z'));

    player.follow({
      sounds: [toSpeech('Cleaning', 0, 1), toSpeech('Dishes', 1, 2)],
      nextTexts: [],
      isRunGoing: true,
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual(['07:00:00.300 Cleaning', '07:00:01.800 Dishes']);
  });

  it('leaves out a sentence that is more than 1 second late', async () => {
    const { player, readPlayed } = openPlayer({ Cleaning: 1 });
    vi.setSystemTime(new Date('2026-12-16T07:00:01.500Z'));

    player.follow({ sounds: [toSpeech('Cleaning', 0, 1)], nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual([]);
  });

  it('plays the default sound when the speech file is gone from the device', async () => {
    const { player, readPlayed } = openPlayer({});

    player.follow({ sounds: [toSpeech('Cleaning', 0, 1)], nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual(['07:00:00.000 /sounds/correct.wav']);
  });

  it('puts the sentences on the audio clock again after the phone interrupted the audio', async () => {
    const { player, readPlayed, readContext, tap } = openPlayer({ Dishes: 1 });
    player.follow({ sounds: [toSpeech('Dishes', 60, 61)], nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(0);

    readContext()?.changeState('interrupted');
    tap();
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual(['07:01:00.000 Dishes', 'stop Dishes', '07:01:00.000 Dishes']);
  });

  it('keeps the audio awake while the page is shown, so that the first sound needs no wake-up', async () => {
    const { player, readContext, tap } = openPlayer({});
    player.follow({ sounds: [], nextTexts: [], isRunGoing: false });

    tap();
    tap();

    expect(readContext()?.states).toEqual(['running']);
  });

  it('lets the audio rest while the page is hidden, except during a run', async () => {
    const { player, readContext, showPage } = openPlayer({});
    player.follow({ sounds: [], nextTexts: [], isRunGoing: false });

    showPage('hidden');
    const stateWithoutRun = readContext()?.state;
    showPage('visible');
    player.follow({ sounds: [], nextTexts: [], isRunGoing: true });
    showPage('hidden');
    const stateDuringRun = readContext()?.state;
    player.follow({ sounds: [], nextTexts: [], isRunGoing: false });

    expect([stateWithoutRun, stateDuringRun, readContext()?.state]).toEqual([
      'suspended',
      'running',
      'suspended',
    ]);
  });

  it('keeps the audio on while music plays on a hidden page, and lets it rest after that', async () => {
    const { player, musicSound, readContext, showPage } = openPlayer({});
    player.follow({ sounds: [], nextTexts: [], isRunGoing: false });
    showPage('hidden');

    musicSound.changeSounding(true);
    const stateDuringMusic = readContext()?.state;
    musicSound.changeSounding(false);

    expect([stateDuringMusic, readContext()?.state]).toEqual(['running', 'suspended']);
  });

  it('loads the default sound before a run, and plays it at once when the run starts', async () => {
    const { player, readPlayed } = openPlayer({});
    player.follow({ sounds: [], nextTexts: [], isRunGoing: false });
    await vi.advanceTimersByTimeAsync(0);
    const fetchAgain = vi.fn();
    vi.stubGlobal('fetch', fetchAgain);

    player.follow({
      sounds: [{ ...toSpeech('Stretch', 0, 1), sound: { type: 'default', text: 'Stretch' } }],
      nextTexts: [],
      isRunGoing: true,
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual(['07:00:00.000 /sounds/correct.wav']);
    expect(fetchAgain).not.toHaveBeenCalled();
  });

  it('waits for the real end of a sentence that the phone holds up, and then plays the next one', async () => {
    const { player, readPlayed, readContext } = openPlayer({ Cleaning: 1, Dishes: 1 });
    const sounds = [toSpeech('Cleaning', 0, 1), toSpeech('Dishes', 1.5, 2.5)];
    player.follow({ sounds, nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(500);

    readContext()!.stalledSeconds = 0.4;
    await vi.advanceTimersByTimeAsync(500);

    expect(readPlayed()).toEqual([
      '07:00:00.000 Cleaning',
      '07:00:01.500 Dishes',
      'stop Dishes',
      '07:00:01.900 Dishes',
    ]);
  });

  it('plays the default sound when reading the speech takes longer than 1 second', async () => {
    const { player, readPlayed } = openPlayer({ Cleaning: 1 }, 3000);

    player.follow({ sounds: [toSpeech('Cleaning', 0, 1)], nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(4000);

    expect(readPlayed()).toEqual(['07:00:02.000 /sounds/correct.wav']);
  });

  it('plays a sentence at once when it was one of the next texts, although reading it is slow', async () => {
    const { player, readPlayed } = openPlayer({ Dishes: 1 }, 3000);
    player.follow({ sounds: [], nextTexts: ['Dishes'], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(5000);

    player.follow({ sounds: [toSpeech('Dishes', 5, 6)], nextTexts: [], isRunGoing: true });

    expect(readPlayed()).toEqual(['07:00:05.000 Dishes']);
  });

  it('plays the sound of a start while the audio needs 2 seconds to wake up', async () => {
    const { player, readPlayed, readContext } = openPlayer({ Dishes: 1 });
    player.follow({ sounds: [], nextTexts: ['Dishes'], isRunGoing: false });
    await vi.advanceTimersByTimeAsync(0);
    const context = readContext()!;
    context.state = 'suspended';
    context.resume = async () => undefined;

    player.follow({ sounds: [toSpeech('Dishes', 0, 1)], nextTexts: [], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(2000);
    context.changeState('running');

    expect(readPlayed()).toEqual(['07:00:02.000 Dishes']);
  });
});
