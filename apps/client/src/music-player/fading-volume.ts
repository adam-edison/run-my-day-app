const LOWERED_SHARE = 0.4;
const LOWER_MILLISECONDS = 100;
const RAISE_MILLISECONDS = 500;
const STEP_MILLISECONDS = 20;

export class FadingVolume {
  private readonly element: HTMLAudioElement;
  private fullVolume = 1;
  private share = 1;
  private isLowered = false;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(element: HTMLAudioElement) {
    this.element = element;
  }

  start(fullVolume: number): void {
    this.endFade();
    this.fullVolume = fullVolume;
    const share = this.toShare();
    this.show(share);
  }

  setLowered(isLowered: boolean): void {
    if (this.isLowered !== isLowered) {
      this.isLowered = isLowered;
      this.fade(isLowered ? LOWER_MILLISECONDS : RAISE_MILLISECONDS);
    }
  }

  private fade(milliseconds: number): void {
    this.endFade();
    const from = this.share;
    const to = this.toShare();
    const startedAt = performance.now();
    this.timer = setInterval(() => {
      const part = Math.min(1, (performance.now() - startedAt) / milliseconds);
      this.show(from + (to - from) * part);

      if (part === 1) {
        this.endFade();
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
