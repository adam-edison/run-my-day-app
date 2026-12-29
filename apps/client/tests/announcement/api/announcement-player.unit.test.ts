import { describe, expect, it, vi } from 'vitest';

import { openPlayer, toSpeech } from '../../_fixtures/announcement/player';

describe('announcement player in the browser', () => {
  it('puts a sentence on the audio clock up to 90 seconds ahead', async () => {
    const { player, readPlayed } = openPlayer({ Cleaning: 1, Dishes: 1 });

    player.follow({
      sounds: [toSpeech('Cleaning', 0, 1), toSpeech('Dishes', 600, 601)],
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
    player.follow({ sounds: [toSpeech('Dishes', 60, 61)], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(500);

    readContext()!.stalledSeconds = 20;
    vi.setSystemTime(new Date('2026-12-16T07:00:20.500Z'));
    await vi.advanceTimersByTimeAsync(1000);

    expect(readPlayed()).toEqual(['07:01:00.000 Dishes', 'stop Dishes', '07:01:00.000 Dishes']);
  });

  it('leaves out a sentence whose moment passed while the audio clock stood still', async () => {
    const { player, readPlayed, readContext } = openPlayer({ Dishes: 1 });
    player.follow({ sounds: [toSpeech('Dishes', 60, 61)], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(500);

    readContext()!.stalledSeconds = 600;
    vi.setSystemTime(new Date('2026-12-16T07:10:00.500Z'));
    await vi.advanceTimersByTimeAsync(1000);

    expect(readPlayed()).toEqual(['07:01:00.000 Dishes', 'stop Dishes']);
  });

  it('stops a sentence that leaves the plan, and moves one that gets another time', async () => {
    const { player, readPlayed } = openPlayer({ Cleaning: 1, Dishes: 1 });
    const sounds = [toSpeech('Cleaning', 0, 1), toSpeech('Dishes', 60, 61)];
    player.follow({ sounds, isRunGoing: true });
    await vi.advanceTimersByTimeAsync(500);

    player.follow({ sounds: [toSpeech('Dishes', 80, 81)], isRunGoing: true });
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
    player.follow({ sounds: [toSpeech('Dishes', 60, 61)], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(0);

    player.follow({ sounds: [toSpeech('Dishes', 60.015, 61.015)], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual(['07:01:00.000 Dishes']);
  });

  it('starts a sentence that is 0.3 seconds late at once, and the next one after its end', async () => {
    const { player, readPlayed } = openPlayer({ Cleaning: 1, Dishes: 1 });
    vi.setSystemTime(new Date('2026-12-16T07:00:00.300Z'));

    player.follow({
      sounds: [toSpeech('Cleaning', 0, 1), toSpeech('Dishes', 1, 2)],
      isRunGoing: true,
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual(['07:00:00.300 Cleaning', '07:00:01.300 Dishes']);
  });

  it('leaves out a sentence that is more than 1 second late', async () => {
    const { player, readPlayed } = openPlayer({ Cleaning: 1 });
    vi.setSystemTime(new Date('2026-12-16T07:00:01.500Z'));

    player.follow({ sounds: [toSpeech('Cleaning', 0, 1)], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual([]);
  });

  it('plays the default sound when the speech file is gone from the device', async () => {
    const { player, readPlayed } = openPlayer({});

    player.follow({ sounds: [toSpeech('Cleaning', 0, 1)], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual(['07:00:00.000 default sound']);
  });

  it('puts the sentences on the audio clock again after the phone interrupted the audio', async () => {
    const { player, readPlayed, readContext, tap } = openPlayer({ Dishes: 1 });
    player.follow({ sounds: [toSpeech('Dishes', 60, 61)], isRunGoing: true });
    await vi.advanceTimersByTimeAsync(0);

    readContext()?.changeState('interrupted');
    tap();
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual(['07:01:00.000 Dishes', 'stop Dishes', '07:01:00.000 Dishes']);
  });

  it('keeps the audio awake while the page is shown, so that the first sound needs no wake-up', async () => {
    const { player, readContext, tap } = openPlayer({});
    player.follow({ sounds: [], isRunGoing: false });

    tap();
    tap();

    expect(readContext()?.states).toEqual(['running']);
  });

  it('lets the audio rest while the page is hidden, except during a run', async () => {
    const { player, readContext, showPage } = openPlayer({});
    player.follow({ sounds: [], isRunGoing: false });

    showPage('hidden');
    const stateWithoutRun = readContext()?.state;
    showPage('visible');
    player.follow({ sounds: [], isRunGoing: true });
    showPage('hidden');
    const stateDuringRun = readContext()?.state;
    player.follow({ sounds: [], isRunGoing: false });

    expect([stateWithoutRun, stateDuringRun, readContext()?.state]).toEqual([
      'suspended',
      'running',
      'suspended',
    ]);
  });

  it('loads the default sound before a run, and plays it at once when the run starts', async () => {
    const { player, readPlayed } = openPlayer({});
    player.follow({ sounds: [], isRunGoing: false });
    await vi.advanceTimersByTimeAsync(0);
    const fetchAgain = vi.fn();
    vi.stubGlobal('fetch', fetchAgain);

    player.follow({
      sounds: [{ ...toSpeech('Stretch', 0, 1), sound: 'default' }],
      isRunGoing: true,
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlayed()).toEqual(['07:00:00.000 default sound']);
    expect(fetchAgain).not.toHaveBeenCalled();
  });
});
