import type {
  MusicSoundInterface,
  SoundReport,
  SoundRequest,
  StartedSound,
} from '@run-my-day/core/music-player';

import type { MusicFilesInterface, MusicSoundClientInput } from '../music-player.domain';
import { FileSound } from '../file-sound';

export class MusicSoundClient implements MusicSoundInterface {
  private readonly musicFiles: MusicFilesInterface;
  private readonly createElement: () => HTMLAudioElement;
  private element: HTMLAudioElement | null = null;

  constructor({ musicFiles, createElement = () => new Audio() }: MusicSoundClientInput) {
    this.musicFiles = musicFiles;
    this.createElement = createElement;
  }

  start({ file, seconds }: SoundRequest, report: (event: SoundReport) => void): StartedSound {
    this.element ??= this.createElement();
    const sound = new FileSound(this.element, seconds, report);
    void this.open(file, sound);
    return sound;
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
