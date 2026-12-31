import type { ScreenPaintInterface } from '../screen-paint.domain';

const LONGEST_WAIT_MILLISECONDS = 200;

export class ScreenPaintClient implements ScreenPaintInterface {
  private painted: Promise<void> | null = null;

  whenPainted(): Promise<void> {
    this.painted ??= waitForPaint().finally(() => {
      this.painted = null;
    });
    return this.painted;
  }
}

async function waitForPaint(): Promise<void> {
  if (document.visibilityState !== 'visible') {
    return;
  }

  const controller = new AbortController();
  const { signal } = controller;
  await new Promise<unknown>(resolve => {
    document.addEventListener('visibilitychange', resolve, { signal });
    requestAnimationFrame(() => setTimeout(resolve, 0));
    setTimeout(resolve, LONGEST_WAIT_MILLISECONDS);
  });
  controller.abort();
}
