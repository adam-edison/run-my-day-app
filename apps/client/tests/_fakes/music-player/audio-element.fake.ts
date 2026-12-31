export class AudioElementFake extends EventTarget {
  src = '';
  currentTime = 0;
  volume = 1;
  paused = true;
  ended = false;
  seeking = false;
  loadCount = 0;
  playRefusal: Error | null = null;

  get element(): HTMLAudioElement {
    return this as unknown as HTMLAudioElement;
  }

  async play(): Promise<void> {
    if (this.playRefusal !== null) {
      throw this.playRefusal;
    }

    this.paused = false;
    this.dispatchEvent(new Event('playing'));
  }

  pause(): void {
    if (!this.paused) {
      this.paused = true;
      this.dispatchEvent(new Event('pause'));
    }
  }

  load(): void {
    this.loadCount += 1;
    this.currentTime = 0;
  }

  removeAttribute(): void {
    this.src = '';
  }

  playTo(seconds: number): void {
    this.currentTime = seconds;
    this.dispatchEvent(new Event('timeupdate'));
  }

  jumpTo(seconds: number): void {
    this.currentTime = seconds;
    this.seeking = true;
    this.dispatchEvent(new Event('timeupdate'));
    this.dispatchEvent(new Event('seeking'));
    this.seeking = false;
    this.dispatchEvent(new Event('timeupdate'));
  }

  end(): void {
    this.paused = true;
    this.ended = true;
    this.dispatchEvent(new Event('pause'));
    this.dispatchEvent(new Event('ended'));
  }

  fail(): void {
    this.dispatchEvent(new Event('error'));
  }
}
