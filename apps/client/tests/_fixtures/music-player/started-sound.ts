import type { SoundReport, SoundRequest } from '@run-my-day/core/music-player';

import { MusicSoundClient } from '../../../src/music-player/api/music-sound.client.web';
import type { OpenedMusicFile } from '../../../src/music-player/music-player.domain';
import { AudioElementFake } from '../../_fakes/music-player/audio-element.fake';

export function startSound(
  opened: OpenedMusicFile | Promise<OpenedMusicFile>,
  { seconds = 0, volume = 1 }: Partial<Pick<SoundRequest, 'seconds' | 'volume'>> = {}
) {
  const audio = new AudioElementFake();
  const reports: SoundReport[] = [];
  const client = new MusicSoundClient({
    musicFiles: { openFile: async () => opened },
    createElement: () => audio.element,
  });
  const request = { file: { folderId: 'music', path: 'green-hour.mp3' }, seconds, volume };
  const sound = client.start(request, event => reports.push(event));
  return { audio, client, sound, reports };
}
