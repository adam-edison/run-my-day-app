import { describe, expect, it, vi } from 'vitest';

import { toMusicPlayerState } from '../../src/music-player/music-player';
import { calmLayer, focusLayer, startCalm } from '../_fixtures/music-player/calm-player';
import { readMusic, toRun } from '../_fixtures/music-player/started-player';

describe('the music player while the app speaks', () => {
  it('looks paused, holds the music, and lets it go on after the voice', async () => {
    const { actor, sent } = await startCalm();

    actor.send({ type: 'voiceStarted', music: 'pause' });
    const during = toMusicPlayerState(actor.getSnapshot());
    actor.send({ type: 'voiceEnded', rewindSeconds: 2.5 });
    const after = toMusicPlayerState(actor.getSnapshot());

    expect(during).toMatchObject({ isPlaying: false, isAppSpeaking: true });
    expect(after).toMatchObject({ isPlaying: true, isAppSpeaking: false });
    expect(sent).toEqual([{ type: 'hold' }, { type: 'release', rewindSeconds: 2.5 }]);
  });

  it('still shows the pause button with lower music, and leaves the sound alone', async () => {
    const { actor, sent } = await startCalm();

    actor.send({ type: 'voiceStarted', music: 'lower' });
    const during = toMusicPlayerState(actor.getSnapshot());
    actor.send({ type: 'voiceEnded', rewindSeconds: 0 });

    expect(during).toMatchObject({ isPlaying: true, isAppSpeaking: true });
    expect(sent).toEqual([]);
  });

  it('rewinds lower music after the voice', async () => {
    const { actor, sent } = await startCalm();

    actor.send({ type: 'voiceStarted', music: 'lower' });
    actor.send({ type: 'voiceEnded', rewindSeconds: 3 });

    expect(sent).toEqual([{ type: 'release', rewindSeconds: 3 }]);
  });

  it('holds the new music of a step until the voice ends', async () => {
    const { actor, sent, started } = await startCalm();

    actor.send({ type: 'voiceStarted', music: 'pause' });
    actor.send(toRun('running', ['morning'], { layers: [calmLayer, focusLayer] }));
    await vi.waitFor(() => expect(readMusic(actor).title).toBe('Second Cup'));
    actor.send({ type: 'voiceEnded', rewindSeconds: 0 });

    expect(started.at(-1)).toMatchObject({ seconds: 0 });
    expect(sent).toEqual([
      { type: 'hold' },
      { type: 'hold' },
      { type: 'release', rewindSeconds: 0 },
    ]);
  });

  it('never rewinds music that you paused before the voice', async () => {
    const { actor, sent } = await startCalm();
    actor.send({ type: 'pauseRequested' });

    actor.send({ type: 'voiceStarted', music: 'lower' });
    actor.send({ type: 'voiceEnded', rewindSeconds: 3 });

    expect(readMusic(actor).isPlaying).toBe(false);
    expect(sent).toEqual([{ type: 'pause' }]);
  });

  it('holds the music again when you resume a run that you paused during the voice', async () => {
    const { actor, sent } = await startCalm();
    actor.send({ type: 'voiceStarted', music: 'pause' });

    actor.send({ type: 'voiceEnded', rewindSeconds: 0 });
    actor.send(toRun('paused', ['morning'], { layers: [calmLayer] }));
    actor.send({ type: 'voiceStarted', music: 'pause' });
    actor.send(toRun('running', ['morning'], { layers: [calmLayer] }));
    actor.send({ type: 'voiceEnded', rewindSeconds: 4 });

    expect(sent).toEqual([
      { type: 'hold' },
      { type: 'release', rewindSeconds: 0 },
      { type: 'pause' },
      { type: 'resume' },
      { type: 'hold' },
      { type: 'release', rewindSeconds: 4 },
    ]);
  });
});
