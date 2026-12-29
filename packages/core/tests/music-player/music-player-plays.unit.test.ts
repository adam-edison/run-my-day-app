import { describe, expect, it } from 'vitest';

import { MusicStoreFake, startMusicPlayer } from '../_fixtures/music-player/started-player';
import { toTestFile } from '../_fixtures/track-file/test-file';

const secondCup = toTestFile('second-cup.mp3', { title: 'Second Cup', lengthInSeconds: 206 });
const doorChime = toTestFile('door-chime.mp3', { title: 'Door Chime', lengthInSeconds: 12 });

describe('when a track counts as played', () => {
  it('counts Second Cup at 0:30, not at 0:29, and only once until its end', async () => {
    const { actor, report, plays } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: [secondCup], index: 0 });

    report({ type: 'soundMoved', seconds: 15 });
    report({ type: 'soundMoved', seconds: 29 });
    const playsAt29Seconds = plays.length;
    report({ type: 'soundMoved', seconds: 30 });
    const playsAt30Seconds = plays.length;
    report({ type: 'soundMoved', seconds: 200 });
    report({ type: 'soundEnded' });

    expect(playsAt29Seconds).toBe(0);
    expect(playsAt30Seconds).toBe(1);
    expect(plays).toEqual([
      {
        title: 'Second Cup',
        artist: secondCup.artist,
        album: secondCup.album,
        lengthInSeconds: 206,
        fileName: 'second-cup.mp3',
      },
    ]);
  });

  it('counts nothing when you press next at 0:29', async () => {
    const { actor, report, plays } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: [secondCup, doorChime], index: 0 });

    report({ type: 'soundMoved', seconds: 29 });
    actor.send({ type: 'nextRequested' });
    report({ type: 'soundMoved', seconds: 2 });

    expect(plays).toEqual([]);
  });

  it('counts Door Chime of 0:12 at its end, and not when you press next at 0:11', async () => {
    const { actor, report, plays } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: [doorChime, doorChime], index: 0 });

    report({ type: 'soundMoved', seconds: 11 });
    actor.send({ type: 'nextRequested' });
    const playsAfterNext = plays.length;
    report({ type: 'soundMoved', seconds: 11.8 });
    report({ type: 'soundEnded' });

    expect(playsAfterNext).toBe(0);
    expect(plays).toHaveLength(1);
  });

  it.each([
    [139, 0],
    [140, 1],
  ])(
    'adds nothing for the move from 0:10 to 2:00, so second %i gives %i plays',
    async (lastSecond, expected) => {
      const { actor, report, plays } = await startMusicPlayer();
      actor.send({ type: 'tracksRequested', tracks: [secondCup], index: 0 });

      report({ type: 'soundMoved', seconds: 10 });
      actor.send({ type: 'seekRequested', seconds: 120 });
      report({ type: 'soundMoved', seconds: lastSecond });

      expect(plays).toHaveLength(expected);
    }
  );

  it('adds nothing for a move that you make with the controls of the browser', async () => {
    const { actor, report, plays } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: [secondCup], index: 0 });

    report({ type: 'soundMoved', seconds: 10 });
    report({ type: 'soundJumped', seconds: 190 });
    report({ type: 'soundMoved', seconds: 205 });
    report({ type: 'soundEnded' });

    expect(plays).toEqual([]);
  });

  it('counts nothing when you jump to the end of a file that is shorter than its scanned length', async () => {
    const { actor, report, plays } = await startMusicPlayer();
    const tooLong = toTestFile('long.mp3', { title: 'Long', lengthInSeconds: 600 });
    actor.send({ type: 'tracksRequested', tracks: [tooLong], index: 0 });

    actor.send({ type: 'seekRequested', seconds: 300 });
    report({ type: 'soundJumped', seconds: 200 });
    report({ type: 'soundMoved', seconds: 200 });
    report({ type: 'soundEnded' });

    expect(plays).toEqual([]);
  });

  it('counts a part that you hear twice both times', async () => {
    const { actor, report, plays } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: [secondCup], index: 0 });

    report({ type: 'soundMoved', seconds: 20 });
    actor.send({ type: 'seekRequested', seconds: 0 });
    report({ type: 'soundMoved', seconds: 9 });
    const playsBefore = plays.length;
    report({ type: 'soundMoved', seconds: 10 });

    expect(playsBefore).toBe(0);
    expect(plays).toHaveLength(1);
  });

  it('counts Door Chime when you hear 0:08, go back, and hear 0:04 again', async () => {
    const { actor, report, plays } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: [doorChime], index: 0 });

    report({ type: 'soundMoved', seconds: 8 });
    actor.send({ type: 'seekRequested', seconds: 0 });
    report({ type: 'soundMoved', seconds: 4 });

    expect(plays).toHaveLength(1);
  });

  it('counts two plays when you play the track again to its end', async () => {
    const { actor, report, plays } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: [secondCup], index: 0 });
    report({ type: 'soundMoved', seconds: 206 });
    report({ type: 'soundEnded' });

    actor.send({ type: 'tracksRequested', tracks: [secondCup], index: 0 });
    report({ type: 'soundMoved', seconds: 206 });
    report({ type: 'soundEnded' });

    expect(plays).toHaveLength(2);
  });

  it('starts a new count when previous goes back to the start at 0:20', async () => {
    const { actor, report, plays } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: [secondCup], index: 0 });
    report({ type: 'soundMoved', seconds: 20 });

    actor.send({ type: 'previousRequested' });
    report({ type: 'soundMoved', seconds: 20 });

    expect(plays).toEqual([]);
  });

  it('continues the same count after a pause', async () => {
    const { actor, report, plays } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: [secondCup], index: 0 });
    report({ type: 'soundPlaying' });
    report({ type: 'soundMoved', seconds: 20 });

    actor.send({ type: 'pauseRequested' });
    report({ type: 'soundPaused' });
    actor.send({ type: 'playRequested' });
    report({ type: 'soundMoved', seconds: 29 });
    const playsBefore = plays.length;
    report({ type: 'soundMoved', seconds: 30 });

    expect(playsBefore).toBe(0);
    expect(plays).toHaveLength(1);
  });

  it('counts 0:20 before a reload and 0:10 after it as one play', async () => {
    const store = new MusicStoreFake();
    const before = await startMusicPlayer({ store });
    before.actor.send({ type: 'tracksRequested', tracks: [secondCup], index: 0 });
    before.report({ type: 'soundPlaying' });
    before.report({ type: 'soundMoved', seconds: 20 });
    before.actor.send({ type: 'pageHidden' });
    before.actor.stop();

    const { actor, report, plays } = await startMusicPlayer({ store });
    actor.send({ type: 'playRequested' });
    report({ type: 'soundMoved', seconds: 30 });

    expect(before.plays).toEqual([]);
    expect(plays).toHaveLength(1);
  });

  it('does not count again after a reload when the track already counted', async () => {
    const store = new MusicStoreFake();
    const before = await startMusicPlayer({ store });
    before.actor.send({ type: 'tracksRequested', tracks: [secondCup], index: 0 });
    before.report({ type: 'soundPlaying' });
    before.report({ type: 'soundMoved', seconds: 31 });
    before.actor.stop();

    const { actor, report, plays } = await startMusicPlayer({ store });
    actor.send({ type: 'playRequested' });
    report({ type: 'soundMoved', seconds: 200 });
    report({ type: 'soundEnded' });

    expect(before.plays).toHaveLength(1);
    expect(plays).toEqual([]);
  });
});
