import type { SoundReport, SoundRequest, StartedSound } from '@run-my-day/core/music-player';
import type { MusicLevel } from '@run-my-day/core/run-music';

import type { LeveledSoundInterface } from '../../../src/music-player/music-player.domain';

export class MusicSoundFake implements LeveledSoundInterface {
  readonly started: SoundRequest[] = [];
  readonly commands: string[] = [];
  level: MusicLevel = 'full';
  isSounding = false;
  private readonly answer: SoundReport;
  private readonly reports: ((event: SoundReport) => void)[] = [];
  private readonly listeners: (() => void)[] = [];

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

  setLevel(level: MusicLevel): void {
    this.level = level;
  }

  followSounding(onChange: () => void): void {
    this.listeners.push(onChange);
  }

  changeSounding(isSounding: boolean): void {
    this.isSounding = isSounding;
    this.listeners.forEach(onChange => onChange());
  }

  report(event: SoundReport): void {
    this.reports.at(-1)?.(event);
  }
}
