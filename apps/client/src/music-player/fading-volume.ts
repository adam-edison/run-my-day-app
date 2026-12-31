const LOWERED_SHARE = 0.4;
const LOWER_MILLISECONDS = 100;
const RAISE_MILLISECONDS = 500;
const STEP_MILLISECONDS = 20;

export class FadingVolume {
  private readonly element: HTMLAudioElement;
  private fullVolume = 1;
  private share = 1;
  private isLowered = false;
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
    const share = this.toShare();

    if (this.isNextFadedIn || this.isLowered) {
      this.show(0);
      this.fade(share, RAISE_MILLISECONDS);
    } else {
      this.show(share);
    }

    this.isNextFadedIn = false;
  }

  fadeOut(): Promise<void> {
    this.isEnding = true;
    this.isNextFadedIn = true;
    return new Promise(resolve => this.fade(0, LOWER_MILLISECONDS, resolve));
  }

  setLowered(isLowered: boolean): void {
    if (this.isLowered === isLowered) {
      return;
    }

    this.isLowered = isLowered;

    if (!this.isEnding) {
      const share = this.toShare();
      this.fade(share, isLowered ? LOWER_MILLISECONDS : RAISE_MILLISECONDS);
    }
  }

  private fade(to: number, milliseconds: number, onEnd?: () => void): void {
    this.endFade();
    const from = this.share;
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

  private toShare(): number {
    return this.isLowered ? LOWERED_SHARE : 1;
  }

  private endFade(): void {
    clearInterval(this.timer ?? undefined);
    this.timer = null;
  }
}
