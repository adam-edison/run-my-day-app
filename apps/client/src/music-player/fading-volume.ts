import type { MusicLevel } from '@run-my-day/core/run-music';

const shares: Record<MusicLevel, number> = { full: 1, lowered: 0.4, silent: 0 };

const FADE_OUT_MILLISECONDS = 50;
const FADE_IN_MILLISECONDS = 500;
const STEP_MILLISECONDS = 10;

export class FadingVolume {
  private readonly element: HTMLAudioElement;
  private fullVolume = 1;
  private share = 1;
  private target = 1;
  private level: MusicLevel = 'full';
  private isEnding = false;
  private isNextFadedIn = false;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(element: HTMLAudioElement) {
    this.element = element;
  }

  start(fullVolume: number): void {
    this.endFade();
    this.fullVolume = fullVolume;
    this.isEnding = false;
    const isFadedIn = this.isNextFadedIn || this.level !== 'full';
    this.isNextFadedIn = false;
    this.target = isFadedIn ? 0 : 1;
    this.show(this.target);
    this.fadeToLevel();
  }

  async fadeOut(): Promise<void> {
    this.isEnding = true;
    this.isNextFadedIn = true;

    if (this.share > 0) {
      await new Promise<void>(resolve => this.fade(0, resolve));
    }
  }

  setLevel(level: MusicLevel): void {
    this.level = level;

    if (!this.isEnding) {
      this.fadeToLevel();
    }
  }

  private fadeToLevel(): void {
    const share = shares[this.level];

    if (share !== this.target) {
      this.fade(share);
    }
  }

  private fade(to: number, onEnd?: () => void): void {
    this.endFade();
    this.target = to;
    const from = this.share;
    const milliseconds = to < from ? FADE_OUT_MILLISECONDS : FADE_IN_MILLISECONDS;
    const startedAt = performance.now();
    this.timer = setInterval(() => {
      const part = Math.min(1, (performance.now() - startedAt) / milliseconds);
      this.show(from + (to - from) * part);

      if (part === 1) {
        this.endFade();
        onEnd?.();
      }
    }, STEP_MILLISECONDS);
  }

  private show(share: number): void {
    this.share = share;
    this.element.volume = this.fullVolume * share;
  }

  private endFade(): void {
    clearInterval(this.timer ?? undefined);
    this.timer = null;
  }
}
