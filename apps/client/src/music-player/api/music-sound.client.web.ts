import type { SoundReport, SoundRequest, StartedSound } from '@run-my-day/core/music-player';
import type { MusicLevel } from '@run-my-day/core/run-music';

import { followGestures } from '../../sound-stream/page-gestures';
import { FileSound } from '../file-sound';
import { MusicOutput } from '../music-output';
import type {
  LeveledSoundInterface,
  MusicFilesInterface,
  MusicSoundClientInput,
  OpenedMusicFile,
} from '../music-player.domain';

export class MusicSoundClient implements LeveledSoundInterface {
  private readonly musicFiles: MusicFilesInterface;
  private readonly outputs: [MusicOutput, MusicOutput];
  private readonly listeners: (() => void)[] = [];
  private isAllowed = false;

  constructor({
    musicFiles,
    soundStream,
    createElement = () => new Audio(),
  }: MusicSoundClientInput) {
    this.musicFiles = musicFiles;
    const first = createElement();
    const second = createElement();
    this.outputs = [new MusicOutput(first, soundStream), new MusicOutput(second, soundStream)];
    this.outputs.forEach(output => this.followOutput(output));
    followGestures(() => this.allowPlay());
  }

  get isSounding(): boolean {
    return this.outputs.some(({ element }) => !element.paused);
  }

  start({ file, ...place }: SoundRequest, report: (event: SoundReport) => void): StartedSound {
    this.outputs.reverse();
    const [output] = this.outputs;
    const sound = new FileSound(output, place, report);
    void this.open(file, { output, sound });
    return sound;
  }

  setLevel(level: MusicLevel): void {
    this.outputs.forEach(({ volume }) => volume.setLevel(level));
  }

  followSounding(onChange: () => void): void {
    this.listeners.push(onChange);
  }

  private followOutput(output: MusicOutput): void {
    const { element } = output;
    element.addEventListener('playing', () => {
      this.outputs.filter(other => other !== output).forEach(other => other.letGo());
      this.reportSounding();
    });
    element.addEventListener('pause', () => this.reportSounding());
  }

  private reportSounding(): void {
    this.listeners.forEach(onChange => onChange());
  }

  private allowPlay(): void {
    if (!this.isAllowed) {
      this.isAllowed = true;
      const idle = this.outputs.filter(({ element }) => element.src === '');
      idle.forEach(({ element }) => element.load());
    }
  }

  private async open(
    file: SoundRequest['file'],
    { output, sound }: { output: MusicOutput; sound: FileSound }
  ): Promise<void> {
    const opened = await this.openFile(file);
    output.letGo();
    await output.freed;
    const isAfterFade = this.outputs.some(({ volume }) => volume.isFadedOut);
    this.outputs.forEach(({ volume }) => volume.forgetFade());
    sound.receive(opened, isAfterFade);
  }

  private async openFile(file: SoundRequest['file']): Promise<OpenedMusicFile> {
    try {
      return await this.musicFiles.openFile(file);
    } catch {
      return { type: 'notFound' };
    }
  }
}
