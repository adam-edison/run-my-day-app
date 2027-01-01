const FULL_PERCENT = 100;
const FADE_OUT_MILLISECONDS = 50;
const FADE_IN_MILLISECONDS = 500;
const STEP_MILLISECONDS = 10;

export class FadingVolume {
  isFadedOut = false;
  private readonly element: HTMLAudioElement;
  private fullVolume = 1;
  private share = 1;
  private target = 1;
  private levelShare = 1;
  private isEnding = false;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(element: HTMLAudioElement) {
    this.element = element;
  }

  start(fullVolume: number, isAfterFade: boolean): void {
    this.endFade();
    this.fullVolume = fullVolume;
    this.isEnding = false;
    this.target = isAfterFade || this.levelShare < 1 ? 0 : 1;
    this.show(this.target);
    this.fadeToLevel();
  }

  async fadeOut(): Promise<void> {
    this.isEnding = true;
    this.isFadedOut = true;

    if (this.share > 0) {
      await new Promise<void>(resolve => this.fade(0, resolve));
    }
  }

  forgetFade(): void {
    this.isFadedOut = false;
  }

  setLevel(percent: number): void {
    this.levelShare = percent / FULL_PERCENT;

    if (!this.isEnding) {
      this.fadeToLevel();
    }
  }

  private fadeToLevel(): void {
    if (this.levelShare !== this.target) {
      this.fade(this.levelShare);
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
