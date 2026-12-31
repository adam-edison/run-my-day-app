import type { SoundReport, SoundRequest, StartedSound } from '@run-my-day/core/music-player';

import type { LoweredSoundInterface, MusicSoundClientInput } from '../music-player.domain';

export class MusicSoundClient implements LoweredSoundInterface {
  constructor(_input: MusicSoundClientInput) {}

  start(_request: SoundRequest, report: (event: SoundReport) => void): StartedSound {
    const refusal = setTimeout(() => report({ type: 'fileUnplayable' }), 0);
    return { send: () => undefined, stop: () => clearTimeout(refusal) };
  }

  setLowered(_isLowered: boolean): void {
    return;
  }
}
