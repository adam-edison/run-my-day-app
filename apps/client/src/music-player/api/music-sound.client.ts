import type { SoundReport, SoundRequest, StartedSound } from '@run-my-day/core/music-player';
import type { MusicLevel } from '@run-my-day/core/run-music';

import type { LeveledSoundInterface, MusicSoundClientInput } from '../music-player.domain';

export class MusicSoundClient implements LeveledSoundInterface {
  readonly isSounding = false;

  constructor(_input: MusicSoundClientInput) {}

  start(_request: SoundRequest, report: (event: SoundReport) => void): StartedSound {
    const refusal = setTimeout(() => report({ type: 'fileUnplayable' }), 0);
    return { send: () => undefined, stop: () => clearTimeout(refusal) };
  }

  setLevel(_level: MusicLevel): void {
    return;
  }

  followSounding(_onChange: () => void): void {
    return;
  }
}
