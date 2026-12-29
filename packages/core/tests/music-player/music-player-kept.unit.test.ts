import { describe, expect, it } from 'vitest';

import {
  MusicStoreFake,
  readMusic,
  startMusicPlayer,
} from '../_fixtures/music-player/started-player';
import { toCatalogOf } from '../_fixtures/music-queue/kitchen';

describe('music during a run', () => {
  it('pauses with the run, and plays again when the run resumes', async () => {
    const { actor, report } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Green Hour'), index: 0 });
    report({ type: 'soundPlaying' });

    actor.send({ type: 'runPaused', runId: 'morning' });
    report({ type: 'soundPaused' });
    const paused = readMusic(actor);
    actor.send({ type: 'runResumed', runId: 'morning' });

    expect(paused.isPlaying).toBe(false);
    expect(readMusic(actor).isPlaying).toBe(true);
  });

  it('stays paused after the run resumes when you had paused the music yourself', async () => {
    const { actor } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Green Hour'), index: 0 });
    actor.send({ type: 'pauseRequested' });

    actor.send({ type: 'runPaused', runId: 'morning' });
    actor.send({ type: 'runResumed', runId: 'morning' });

    expect(readMusic(actor).isPlaying).toBe(false);
  });

  it('stays paused when the paused run is stopped, also after a later run resumes', async () => {
    const { actor } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Green Hour'), index: 0 });

    actor.send({ type: 'runPaused', runId: 'morning' });
    actor.send({ type: 'runEnded', runId: 'morning' });
    actor.send({ type: 'runPaused', runId: 'morning' });
    actor.send({ type: 'runResumed', runId: 'morning' });

    expect(readMusic(actor).isPlaying).toBe(false);
  });

  it('stays paused when another run resumes, and plays when the run that paused it resumes', async () => {
    const { actor } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Green Hour'), index: 0 });
    actor.send({ type: 'runPaused', runId: 'morning' });

    actor.send({ type: 'runPaused', runId: 'evening' });
    actor.send({ type: 'runResumed', runId: 'evening' });
    actor.send({ type: 'runEnded', runId: 'evening' });
    const afterEvening = readMusic(actor);
    actor.send({ type: 'runResumed', runId: 'morning' });

    expect(afterEvening.isPlaying).toBe(false);
    expect(readMusic(actor).isPlaying).toBe(true);
  });

  it('stays paused when you pause it yourself after the computer had started it again', async () => {
    const { actor, report } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Green Hour'), index: 0 });
    actor.send({ type: 'runPaused', runId: 'morning' });
    report({ type: 'soundPlaying' });

    actor.send({ type: 'pauseRequested' });
    actor.send({ type: 'runResumed', runId: 'morning' });

    expect(readMusic(actor).isPlaying).toBe(false);
  });

  it('plays when you start it yourself while the run is paused', async () => {
    const { actor } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Green Hour'), index: 0 });
    actor.send({ type: 'runPaused', runId: 'morning' });

    actor.send({ type: 'playRequested' });

    expect(readMusic(actor).isPlaying).toBe(true);
  });
});

describe('music after a reload', () => {
  it('shows the same track at the same place, paused, and continues there on play', async () => {
    const store = new MusicStoreFake();
    const before = await startMusicPlayer({ store });
    const tracks = toCatalogOf('Sunday Socks', 'Second Cup', 'First Coffee');
    before.actor.send({ type: 'tracksRequested', tracks, index: 1 });
    before.report({ type: 'soundPlaying' });
    before.report({ type: 'soundMoved', seconds: 61.5 });
    before.report({ type: 'soundMoved', seconds: 63 });
    before.actor.send({ type: 'pageHidden' });
    before.actor.stop();

    const { actor, started } = await startMusicPlayer({ store });
    const restored = readMusic(actor);
    const startedBeforePlay = started.length;
    actor.send({ type: 'playRequested' });

    expect(restored).toEqual({
      title: 'Second Cup',
      isPlaying: false,
      seconds: 63,
      message: null,
    });
    expect(startedBeforePlay).toBe(0);
    expect(started).toEqual([{ file: { folderId: 'music', path: 'second-cup.mp3' }, seconds: 63 }]);
    actor.send({ type: 'nextRequested' });
    expect(readMusic(actor).title).toBe('First Coffee');
  });

  it('saves the place each 5 seconds while the music plays', async () => {
    const { actor, report, store } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Green Hour'), index: 0 });
    report({ type: 'soundPlaying' });

    report({ type: 'soundMoved', seconds: 4.9 });
    const early = store.saved?.seconds;
    report({ type: 'soundMoved', seconds: 5.1 });

    expect(early).toBe(0);
    expect(store.saved?.seconds).toBe(5.1);
  });

  it('plays again with a run that had paused the music before the reload', async () => {
    const store = new MusicStoreFake();
    const before = await startMusicPlayer({ store });
    before.actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Green Hour'), index: 0 });
    before.report({ type: 'soundPlaying' });
    before.actor.send({ type: 'runPaused', runId: 'morning' });
    before.actor.stop();

    const { actor } = await startMusicPlayer({ store });
    actor.send({ type: 'runResumed', runId: 'morning' });

    expect(readMusic(actor)).toMatchObject({ title: 'Green Hour', isPlaying: true });
  });

  it('stays paused with a later run when the run that paused it was stopped before the reload', async () => {
    const store = new MusicStoreFake();
    const before = await startMusicPlayer({ store });
    before.actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Green Hour'), index: 0 });
    before.report({ type: 'soundPlaying' });
    before.actor.send({ type: 'runPaused', runId: 'morning' });
    before.actor.send({ type: 'runEnded', runId: 'morning' });
    before.actor.stop();

    const { actor } = await startMusicPlayer({ store });
    actor.send({ type: 'runResumed', runId: 'morning' });

    expect(readMusic(actor)).toMatchObject({ title: 'Green Hour', isPlaying: false });
  });

  it('keeps the bar and says why when access to the folder is refused after the reload', async () => {
    const store = new MusicStoreFake();
    const before = await startMusicPlayer({ store });
    before.actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Green Hour'), index: 0 });
    before.report({ type: 'soundPlaying' });
    before.actor.stop();

    const { actor, report } = await startMusicPlayer({ store });
    actor.send({ type: 'playRequested' });
    report({ type: 'accessRefused' });

    expect(readMusic(actor)).toMatchObject({
      title: 'Green Hour',
      isPlaying: false,
      message: 'noAccess',
    });
  });

  it('keeps the new tracks when you pause before the first one makes a sound', async () => {
    const store = new MusicStoreFake();
    const before = await startMusicPlayer({ store });
    const old = toCatalogOf('Sunday Socks', 'Second Cup');
    before.actor.send({ type: 'tracksRequested', tracks: old, index: 0 });
    before.report({ type: 'soundPlaying' });
    const tracks = toCatalogOf('First Coffee', 'Green Hour');
    before.actor.send({ type: 'tracksRequested', tracks, index: 1 });
    before.actor.send({ type: 'pauseRequested' });
    before.actor.stop();

    const { actor } = await startMusicPlayer({ store });

    expect(readMusic(actor).title).toBe('Green Hour');
  });

  it('says that nothing can play when the file of the last kept track is gone', async () => {
    const store = new MusicStoreFake();
    const before = await startMusicPlayer({ store });
    before.actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Green Hour'), index: 0 });
    before.report({ type: 'soundPlaying' });
    before.actor.stop();

    const { actor, report } = await startMusicPlayer({ store });
    actor.send({ type: 'playRequested' });
    report({ type: 'fileUnplayable' });

    expect(readMusic(actor)).toMatchObject({ title: null, message: 'nothingPlays' });
  });

  it('plays the next track when the file of the kept track is gone', async () => {
    const store = new MusicStoreFake();
    const before = await startMusicPlayer({ store });
    const tracks = toCatalogOf('Sunday Socks', 'Second Cup');
    before.actor.send({ type: 'tracksRequested', tracks, index: 0 });
    before.report({ type: 'soundPlaying' });
    before.actor.stop();

    const { actor, report } = await startMusicPlayer({ store });
    actor.send({ type: 'playRequested' });
    report({ type: 'fileUnplayable' });

    expect(readMusic(actor)).toMatchObject({ title: 'Second Cup', isPlaying: true });
  });

  it('stops the sound and forgets the music in memory when the app closes for the user', async () => {
    const { actor, commands } = await startMusicPlayer();
    actor.send({ type: 'tracksRequested', tracks: toCatalogOf('Green Hour'), index: 0 });

    actor.send({ type: 'closed' });

    expect(readMusic(actor).title).toBeNull();
    expect(commands).toEqual(['stop']);
  });
});
