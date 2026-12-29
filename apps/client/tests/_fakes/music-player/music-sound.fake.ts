import type {
  MusicSoundInterface,
  SoundReport,
  SoundRequest,
  StartedSound,
} from '@run-my-day/core/music-player';

export class MusicSoundFake implements MusicSoundInterface {
  readonly started: SoundRequest[] = [];
  readonly commands: string[] = [];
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

  report(event: SoundReport): void {
    this.reports.at(-1)?.(event);
  }
}
