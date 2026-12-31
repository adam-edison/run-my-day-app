import { describe, expect, it, vi } from 'vitest';

import type { OpenedMusicFile } from '../../../src/music-player/music-player.domain';
import { startSound } from '../../_fixtures/music-player/started-sound';

describe('the sound of a music file in the browser', () => {
  it('plays the file from the asked place, and reports the place and the end', async () => {
    const file = new Blob(['green hour']);
    const { audio, reports } = startSound({ type: 'opened', file }, { seconds: 63 });

    await vi.waitFor(() => expect(reports).toEqual([{ type: 'soundPlaying' }]));
    const startPlace = audio.currentTime;
    audio.playTo(64);
    audio.end();

    expect(startPlace).toBe(63);
    expect(audio.src).toMatch(/^blob:/);
    expect(reports.slice(1)).toEqual([{ type: 'soundMoved', seconds: 64 }, { type: 'soundEnded' }]);
  });

  it('plays the music of a routine more quietly than your own music', async () => {
    const file = new Blob(['green hour']);
    const own = startSound({ type: 'opened', file }, { volume: 1 });
    const routine = startSound({ type: 'opened', file }, { volume: 0.6 });

    await vi.waitFor(() => expect(routine.audio.paused).toBe(false));

    expect([own.audio.volume, routine.audio.volume]).toEqual([1, 0.6]);
  });

  it('reports a move with the controls of the browser as a jump, and not as heard sound', async () => {
    const { audio, reports } = startSound({ type: 'opened', file: new Blob(['a']) });
    await vi.waitFor(() => expect(audio.paused).toBe(false));

    audio.playTo(10);
    audio.jumpTo(120);
    audio.playTo(121);

    expect(reports.slice(1)).toEqual([
      { type: 'soundMoved', seconds: 10 },
      { type: 'soundJumped', seconds: 120 },
      { type: 'soundJumped', seconds: 120 },
      { type: 'soundMoved', seconds: 120 },
      { type: 'soundMoved', seconds: 121 },
    ]);
  });

  it('pauses, moves to another place, and resumes', async () => {
    const { audio, sound, reports } = startSound({ type: 'opened', file: new Blob(['a']) });
    await vi.waitFor(() => expect(audio.paused).toBe(false));

    sound.send({ type: 'pause' });
    sound.send({ type: 'seek', seconds: 90 });
    const isPaused = audio.paused;
    sound.send({ type: 'resume' });

    expect(isPaused).toBe(true);
    expect(audio.currentTime).toBe(90);
    expect(audio.paused).toBe(false);
    expect(reports).toEqual([
      { type: 'soundPlaying' },
      { type: 'soundPaused' },
      { type: 'soundPlaying' },
    ]);
  });

  it('reports the end when it resumes at the end, and does not start again', async () => {
    const { audio, sound, reports } = startSound({ type: 'opened', file: new Blob(['a']) });
    await vi.waitFor(() => expect(audio.paused).toBe(false));
    sound.send({ type: 'pause' });
    audio.ended = true;

    sound.send({ type: 'resume' });

    expect(audio.paused).toBe(true);
    expect(reports.at(-1)).toEqual({ type: 'soundEnded' });
  });

  it('stays paused at the new place when it is paused and moved before the file is open', async () => {
    const opening = Promise.withResolvers<OpenedMusicFile>();
    const { audio, sound, reports } = startSound(opening.promise);

    sound.send({ type: 'pause' });
    sound.send({ type: 'seek', seconds: 30 });
    opening.resolve({ type: 'opened', file: new Blob(['a']) });

    await vi.waitFor(() => expect(audio.src).not.toBe(''));
    expect(audio.paused).toBe(true);
    expect(audio.currentTime).toBe(30);
    expect(reports).toEqual([]);
  });

  it('reports a pause when the browser does not let the page start sound', async () => {
    const opening = Promise.withResolvers<OpenedMusicFile>();
    const { audio, reports } = startSound(opening.promise);
    audio.playRefusal = new DOMException('Press the page first.', 'NotAllowedError');

    opening.resolve({ type: 'opened', file: new Blob(['a']) });

    await vi.waitFor(() => expect(reports).toEqual([{ type: 'soundPaused' }]));
  });

  it.each([
    [{ type: 'refused' }, 'accessRefused'],
    [{ type: 'notFound' }, 'fileUnplayable'],
    [{ type: 'gone' }, 'fileGone'],
  ] as const)('answers the opened file %o with the report %s', async (opened, report) => {
    const { reports } = startSound(opened);

    await vi.waitFor(() => expect(reports).toEqual([{ type: report }]));
  });

  it('readies both players on your first press, because Safari asks for a press', async () => {
    const opening = Promise.withResolvers<OpenedMusicFile>();
    const { audio, next, press } = startSound(opening.promise);

    press();
    press();

    expect([audio.loadCount, next.loadCount]).toEqual([1, 1]);
  });

  it('reports a file that the browser cannot play', async () => {
    const { audio, reports } = startSound({ type: 'opened', file: new Blob(['text']) });
    await vi.waitFor(() => expect(audio.src).not.toBe(''));

    audio.fail();

    expect(reports.at(-1)).toEqual({ type: 'fileUnplayable' });
  });

  it('gives the file back and reports nothing more after another track replaces it', async () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL');
    const opened = startSound({ type: 'opened', file: new Blob(['a']) });
    const { audio, client, sound, reports } = opened;
    await vi.waitFor(() => expect(audio.paused).toBe(false));
    const address = audio.src;
    const next = { file: { folderId: 'music', path: 'calm.mp3' }, seconds: 0, volume: 1 };

    sound.stop();
    client.start(next, () => undefined);
    audio.playTo(5);

    await vi.waitFor(() => expect(revoke).toHaveBeenCalledWith(address));
    expect(audio.src).toBe('');
    expect(reports).toEqual([{ type: 'soundPlaying' }]);
  });

  it('never starts when it is stopped before the file is open', async () => {
    const opening = Promise.withResolvers<OpenedMusicFile>();
    const { audio, sound, reports } = startSound(opening.promise);

    sound.stop();
    opening.resolve({ type: 'opened', file: new Blob(['a']) });
    await opening.promise;
    await Promise.resolve();

    expect(audio.src).toBe('');
    expect(reports).toEqual([]);
  });
});
