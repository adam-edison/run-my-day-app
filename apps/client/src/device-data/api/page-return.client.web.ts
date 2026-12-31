import type { PageReturnInterface } from '../page-return.domain';

export class PageReturnClient implements PageReturnInterface {
  private announcedReturn: Event | null = null;

  start(): () => void {
    const controller = new AbortController();
    document.addEventListener('visibilitychange', event => this.holdReturn(event), {
      capture: true,
      signal: controller.signal,
    });
    return () => controller.abort();
  }

  private holdReturn(event: Event): void {
    if (event === this.announcedReturn || document.visibilityState !== 'visible') {
      return;
    }

    event.stopImmediatePropagation();
    setTimeout(() => this.announceReturn(), 0);
  }

  private announceReturn(): void {
    if (document.visibilityState !== 'visible') {
      return;
    }

    this.announcedReturn = new Event('visibilitychange', { bubbles: true });
    document.dispatchEvent(this.announcedReturn);
  }
}
