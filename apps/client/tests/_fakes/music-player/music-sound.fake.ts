import type { SoundReport, SoundRequest, StartedSound } from '@run-my-day/core/music-player';

import type { LoweredSoundInterface } from '../../../src/music-player/music-player.domain';

export class MusicSoundFake implements LoweredSoundInterface {
  readonly started: SoundRequest[] = [];
  readonly commands: string[] = [];
  isLowered = false;
  private readonly answer: SoundReport;
  private readonly reports: ((event: SoundReport) => void)[] = [];

  constructor(answer: SoundReport = { type: 'soundPlaying' }) {
    this.answer = answer;
  }

  get startedPaths(): string[] {
    return this.started.map(({ file }) => file.path);
  }

  start(request: SoundRequest, report: (event: SoundReport) => void): StartedSound {
    this.started.push(request);
    this.reports.push(report);
    report(this.answer);
    return {
      send: command => this.commands.push(command.type),
      stop: () => this.commands.push('stop'),
    };
  }

  setLowered(isLowered: boolean): void {
    this.isLowered = isLowered;
  }

  report(event: SoundReport): void {
    this.reports.at(-1)?.(event);
  }
}
