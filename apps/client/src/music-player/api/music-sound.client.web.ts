import type { SoundReport, SoundRequest, StartedSound } from '@run-my-day/core/music-player';
import type { MusicLevel } from '@run-my-day/core/run-music';

import { FadingVolume } from '../fading-volume';
import { FileSound } from '../file-sound';
import type {
  LeveledSoundInterface,
  MusicFilesInterface,
  MusicSoundClientInput,
  OpenedMusicFile,
  SoundOutput,
} from '../music-player.domain';

export class MusicSoundClient implements LeveledSoundInterface {
  private readonly musicFiles: MusicFilesInterface;
  private readonly createElement: () => HTMLAudioElement;
  private output: SoundOutput | null = null;
  private level: MusicLevel = 'full';

  constructor({ musicFiles, createElement = () => new Audio() }: MusicSoundClientInput) {
    this.musicFiles = musicFiles;
    this.createElement = createElement;
  }

  get isSounding(): boolean {
    return this.output !== null && !this.output.element.paused;
  }

  start({ file, ...place }: SoundRequest, report: (event: SoundReport) => void): StartedSound {
    this.output ??= this.createOutput();
    const { output } = this;
    const sound = new FileSound(output, place, report);
    void this.open(file, { output, sound });
    return sound;
  }

  setLevel(level: MusicLevel): void {
    this.level = level;
    this.output?.volume.setLevel(level);
  }

  private createOutput(): SoundOutput {
    const element = this.createElement();
    const volume = new FadingVolume(element);
    volume.setLevel(this.level);
    return { element, volume, freed: Promise.resolve() };
  }

  private async open(
    file: SoundRequest['file'],
    { output, sound }: { output: SoundOutput; sound: FileSound }
  ): Promise<void> {
    const opened = await this.openFile(file);
    await output.freed;
    sound.receive(opened);
  }

  private async openFile(file: SoundRequest['file']): Promise<OpenedMusicFile> {
    try {
      return await this.musicFiles.openFile(file);
    } catch {
      return { type: 'notFound' };
    }
  }
}
