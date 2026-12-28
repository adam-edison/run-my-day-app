import type {
  MusicSoundInterface,
  SoundReport,
  SoundRequest,
  StartedSound,
} from '@run-my-day/core/music-player';

import type { MusicSoundClientInput } from '../music-player.domain';

export class MusicSoundClient implements MusicSoundInterface {
  constructor(_input: MusicSoundClientInput) {}

  start(_request: SoundRequest, report: (event: SoundReport) => void): StartedSound {
    const refusal = setTimeout(() => report({ type: 'fileUnplayable' }), 0);
    return { send: () => undefined, stop: () => clearTimeout(refusal) };
  }
}
