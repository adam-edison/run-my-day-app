import type { SoundReport, SoundRequest } from '@run-my-day/core/music-player';
import { onTestFinished, vi } from 'vitest';

import { MusicSoundClient } from '../../../src/music-player/api/music-sound.client.web';
import { SoundStreamClient } from '../../../src/sound-stream/api/sound-stream.client';
import type { OpenedMusicFile } from '../../../src/music-player/music-player.domain';
import { AudioContextFake } from '../../_fakes/announcement/audio-context.fake';
import { AudioElementFake } from '../../_fakes/music-player/audio-element.fake';

export function startSound(
  opened: OpenedMusicFile | Promise<OpenedMusicFile>,
  { seconds = 0, volume = 1 }: Partial<Pick<SoundRequest, 'seconds' | 'volume'>> = {}
) {
  const page = new EventTarget();
  vi.stubGlobal('document', page);
  AudioContextFake.opened = [];
  vi.stubGlobal('AudioContext', AudioContextFake);
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  const next = new AudioElementFake();
  const audio = new AudioElementFake();
  const created = [next, audio];
  const soundStream = new SoundStreamClient();
  const reports: SoundReport[] = [];
  const client = new MusicSoundClient({
    musicFiles: { openFile: async () => opened },
    soundStream,
    createElement: () => created.shift()!.element,
  });
  const request = { file: { folderId: 'music', path: 'green-hour.mp3' }, seconds, volume };
  const sound = client.start(request, event => reports.push(event));
  return {
    audio,
    next,
    client,
    sound,
    reports,
    press: () => page.dispatchEvent(new Event('click')),
    readContexts: () => AudioContextFake.opened,
  };
}
