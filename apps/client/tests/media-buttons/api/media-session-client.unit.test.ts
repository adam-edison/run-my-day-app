import { mediaButtonNames } from '@run-my-day/core/media-buttons';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { MediaSessionClient } from '../../../src/media-buttons/api/media-session.client.web';
import { toQuietSound } from '../../../src/media-buttons/quiet-sound.helpers';
import { stubBrowserMedia } from '../../_fixtures/media-buttons/browser-media';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('media session in the browser', () => {
  it('plays a looping sound, and reports each key of the phone as its button', () => {
    const { handlers, sound } = stubBrowserMedia();
    const mediaSession = new MediaSessionClient();
    const onPress = vi.fn();

    mediaSession.start(onPress);
    mediaSession.offerButtons([...mediaButtonNames]);
    const keys = ['pause', 'play', 'nexttrack', 'previoustrack', 'seekforward', 'seekbackward'];
    keys.forEach(key => handlers.get(key)?.());

    expect(sound.loop).toBe(true);
    expect(sound.play).toHaveBeenCalledOnce();
    expect(onPress.mock.calls).toEqual([
      ['playPause'],
      ['playPause'],
      ['nextTrack'],
      ['previousTrack'],
      ['fastForward'],
      ['rewind'],
    ]);
  });

  it('leaves out a button that is not offered', () => {
    const { handlers } = stubBrowserMedia();
    const mediaSession = new MediaSessionClient();
    mediaSession.start(vi.fn());
    mediaSession.offerButtons([...mediaButtonNames]);

    mediaSession.offerButtons(['playPause', 'nextTrack']);

    expect([...handlers.keys()]).toEqual(['play', 'pause', 'nexttrack']);
  });

  it('shows the step, the time with the routine, and the played time', () => {
    const { session } = stubBrowserMedia();
    const mediaSession = new MediaSessionClient();
    mediaSession.start(vi.fn());

    mediaSession.show({
      title: 'Shower',
      text: '7:41 left · Morning routine',
      lengthSeconds: 600,
      playedSeconds: 139,
    });

    expect(session.metadata).toMatchObject({
      title: 'Shower',
      artist: '7:41 left · Morning routine',
    });
    expect(session.playbackState).toBe('playing');
    expect(session.setPositionState).toHaveBeenLastCalledWith({ duration: 600, position: 139 });
  });

  it('stops the sound, and removes the notification and the buttons when the run ends', () => {
    const { handlers, session, sound } = stubBrowserMedia();
    const mediaSession = new MediaSessionClient();
    const stop = mediaSession.start(vi.fn());
    mediaSession.offerButtons([...mediaButtonNames]);
    mediaSession.show({ title: 'Shower', text: '', lengthSeconds: 600, playedSeconds: 0 });

    stop();

    expect(sound.pause).toHaveBeenCalledOnce();
    expect(sound.src).toBe('');
    expect(sound.load).toHaveBeenCalledOnce();
    expect(session.metadata).toBeNull();
    expect(session.playbackState).toBe('none');
    expect(handlers.size).toBe(0);
  });

  it('plays the sound at the first press when the browser refuses it, and not at later presses', async () => {
    const { sound, page } = stubBrowserMedia();
    sound.play.mockRejectedValueOnce(new Error('Not allowed'));
    new MediaSessionClient().start(vi.fn());
    await Promise.resolve();
    const playsBeforePress = sound.play.mock.calls.length;

    page.dispatchEvent(new Event('click'));
    page.dispatchEvent(new Event('keydown'));
    page.dispatchEvent(new Event('click'));

    expect([playsBeforePress, sound.play.mock.calls.length]).toEqual([1, 2]);
  });

  it('plays no sound at a press after the run ended', async () => {
    const { sound, page } = stubBrowserMedia();
    sound.play.mockRejectedValueOnce(new Error('Not allowed'));
    const stop = new MediaSessionClient().start(vi.fn());
    await Promise.resolve();
    stop();

    page.dispatchEvent(new Event('click'));

    expect(sound.play).toHaveBeenCalledOnce();
  });

  it('plays the sound again in the next run', () => {
    const { sound } = stubBrowserMedia();
    const mediaSession = new MediaSessionClient();

    mediaSession.start(vi.fn())();
    mediaSession.start(vi.fn());

    expect(sound.src).toMatch(/^blob:/);
    expect(sound.play).toHaveBeenCalledTimes(2);
  });

  it('does nothing in a browser without a media session', () => {
    vi.stubGlobal('navigator', {});
    const mediaSession = new MediaSessionClient();

    const stop = mediaSession.start(vi.fn());
    mediaSession.offerButtons(['playPause']);
    mediaSession.show({ title: 'Shower', text: '', lengthSeconds: 600, playedSeconds: 0 });

    expect(stop).not.toThrow();
  });
});

describe('the quiet sound', () => {
  it('lasts 10 seconds, and its loudest sample is 60 dB below the loudest possible one', async () => {
    const bytes = await toQuietSound().arrayBuffer();
    const samples = [...new Int16Array(bytes.slice(44))];
    const samplesPerSecond = new DataView(bytes).getUint32(24, true);

    expect(samples.length / samplesPerSecond).toBe(10);
    expect(samples.reduce((loudest, sample) => Math.max(loudest, sample), 0)).toBe(33);
  });
});
