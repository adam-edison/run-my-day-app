import type { SoundReport, SoundRequest, StartedSound } from '@run-my-day/core/music-player';

import { FadingVolume } from '../fading-volume';
import { FileSound } from '../file-sound';
import type {
  LoweredSoundInterface,
  MusicFilesInterface,
  MusicSoundClientInput,
  SoundOutput,
} from '../music-player.domain';

export class MusicSoundClient implements LoweredSoundInterface {
  private readonly musicFiles: MusicFilesInterface;
  private readonly createElement: () => HTMLAudioElement;
  private output: SoundOutput | null = null;
  private isLowered = false;

  constructor({ musicFiles, createElement = () => new Audio() }: MusicSoundClientInput) {
    this.musicFiles = musicFiles;
    this.createElement = createElement;
  }

  start({ file, ...place }: SoundRequest, report: (event: SoundReport) => void): StartedSound {
    this.output ??= this.createOutput();
    const sound = new FileSound(this.output, place, report);
    void this.open(file, sound);
    return sound;
  }

  setLowered(isLowered: boolean): void {
    this.isLowered = isLowered;
    this.output?.volume.setLowered(isLowered);
  }

  private createOutput(): SoundOutput {
    const element = this.createElement();
    const volume = new FadingVolume(element);
    volume.setLowered(this.isLowered);
    return { element, volume };
  }

  private async open(file: SoundRequest['file'], sound: FileSound): Promise<void> {
    try {
      const opened = await this.musicFiles.openFile(file);
      sound.receive(opened);
    } catch {
      sound.receive({ type: 'notFound' });
    }
  }
}
