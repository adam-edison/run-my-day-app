import {
  type SoundCommand,
  type SoundReport,
  type SoundRequest,
  type StartedSound,
  toSecondsAfterVoice,
} from '@run-my-day/core/music-player';

import type { FadingVolume } from './fading-volume';
import type { OpenedMusicFile } from './music-player.domain';
import type { MusicOutput } from './music-output';

const unopenedReports = {
  refused: 'accessRefused',
  notFound: 'fileUnplayable',
  gone: 'fileGone',
} as const;

export class FileSound implements StartedSound {
  private readonly output: MusicOutput;
  private readonly element: HTMLAudioElement;
  private readonly listening = new AbortController();
  private readonly report: (event: SoundReport) => void;
  private readonly volume: FadingVolume;
  private readonly fullVolume: number;
  private startSeconds: number;
  private earliestSeconds: number;
  private address: string | null = null;
  private isWanted = true;
  private heldAt: number | null = null;

  constructor(
    output: MusicOutput,
    { seconds, volume }: Pick<SoundRequest, 'seconds' | 'volume'>,
    report: (event: SoundReport) => void
  ) {
    this.output = output;
    this.element = output.element;
    this.startSeconds = seconds;
    this.earliestSeconds = seconds;
    this.volume = output.volume;
    this.fullVolume = volume;
    this.report = event => {
      if (!this.listening.signal.aborted) {
        report(event);
      }
    };
  }

  receive(opened: OpenedMusicFile, isAfterFade: boolean): void {
    if (this.listening.signal.aborted) {
      return;
    }

    if (opened.type !== 'opened') {
      this.report({ type: unopenedReports[opened.type] });
      return;
    }

    this.listen();
    this.output.connect();
    this.address = URL.createObjectURL(opened.file);
    this.element.src = this.address;
    this.element.currentTime = this.startSeconds;
    this.volume.start(this.fullVolume, isAfterFade);

    if (this.isWanted) {
      void this.play();
    }
  }

  send(command: SoundCommand): void {
    if (command.type === 'seek') {
      this.seek(command.seconds);
    } else if (command.type === 'hold') {
      this.hold();
    } else if (command.type === 'release') {
      this.release(command.rewindSeconds);
    } else {
      this.playOrPause(command.type === 'resume');
    }
  }

  stop(): void {
    this.listening.abort();

    if (this.address !== null) {
      this.output.freed = this.close(this.address);
    }
  }

  private playOrPause(isWanted: boolean): void {
    this.isWanted = isWanted;

    if (this.address === null) {
      return;
    }

    if (this.isWanted) {
      this.resume();
    } else {
      this.element.pause();
    }
  }

  private hold(): void {
    if (this.heldAt !== null) {
      return;
    }

    if (this.address === null) {
      this.heldAt = this.startSeconds;
      return;
    }

    this.reportPlace();
    this.heldAt = this.element.currentTime;
    this.earliestSeconds = 0;
  }

  private release(rewindSeconds: number): void {
    const { ended, currentTime } = this.element;
    const stoppedAt = this.heldAt ?? currentTime;
    this.heldAt = null;

    if (this.address === null) {
      return;
    }

    const place = { stoppedAt, earliest: this.earliestSeconds };
    const seconds = toSecondsAfterVoice(place, rewindSeconds);
    this.seek(seconds);

    if (ended && this.isWanted) {
      void this.play();
    }
  }

  private async close(address: string): Promise<void> {
    if (!this.element.paused) {
      const released = this.output.hold();
      await this.volume.fadeOut();
      await released;
      this.element.pause();
    }

    this.element.removeAttribute('src');
    this.element.load();
    URL.revokeObjectURL(address);
  }

  private resume(): void {
    if (this.element.ended) {
      this.report({ type: 'soundEnded' });
    } else {
      void this.play();
    }
  }

  private seek(seconds: number): void {
    this.startSeconds = seconds;
    this.earliestSeconds = 0;

    if (this.address !== null) {
      this.element.currentTime = seconds;
    }
  }

  private listen(): void {
    const { element, report } = this;
    const { signal } = this.listening;
    element.addEventListener('playing', () => report({ type: 'soundPlaying' }), { signal });
    element.addEventListener('ended', () => this.reportEnd(), { signal });
    element.addEventListener('error', () => report({ type: 'fileUnplayable' }), { signal });
    element.addEventListener('pause', () => this.reportPause(), { signal });
    element.addEventListener('timeupdate', () => this.reportPlace(), { signal });
    element.addEventListener('seeking', () => this.reportPlace(), { signal });
  }

  private reportPlace(): void {
    if (this.heldAt === null) {
      const { seeking, currentTime } = this.element;
      this.report({ type: seeking ? 'soundJumped' : 'soundMoved', seconds: currentTime });
    }
  }

  private reportEnd(): void {
    if (this.heldAt === null) {
      this.report({ type: 'soundEnded' });
    }
  }

  private reportPause(): void {
    if (this.element.paused && !this.element.ended) {
      this.report({ type: 'soundPaused' });
    }
  }

  private async play(): Promise<void> {
    try {
      await this.element.play();
    } catch (error) {
      this.reportRefusedPlay(error);
    }
  }

  private reportRefusedPlay(error: unknown): void {
    const name = error instanceof Error ? error.name : '';

    if (name === 'NotAllowedError') {
      this.report({ type: 'soundPaused' });
    } else if (name !== 'AbortError') {
      this.report({ type: 'fileUnplayable' });
    }
  }
}
