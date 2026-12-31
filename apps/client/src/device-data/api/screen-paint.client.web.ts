import type { ScreenPaintInterface } from '../screen-paint.domain';

const LONGEST_WAIT_MILLISECONDS = 200;

export class ScreenPaintClient implements ScreenPaintInterface {
  private painted: Promise<void> | null = null;
  private lastTurn: Promise<void> | null = null;

  whenPainted(): Promise<void> {
    this.painted ??= waitForPaint().finally(() => {
      this.painted = null;
    });
    const turn = waitForTurn(this.lastTurn, this.painted).finally(() => {
      if (this.lastTurn === turn) {
        this.lastTurn = null;
      }
    });
    this.lastTurn = turn;
    return turn;
  }

  whenSaved(): Promise<void> {
    return this.lastTurn === null ? Promise.resolve() : this.whenPainted();
  }
}

async function waitForTurn(lastTurn: Promise<void> | null, painted: Promise<void>): Promise<void> {
  await painted;

  if (lastTurn !== null) {
    await lastTurn;
    await waitWhileVisible(resolve => setTimeout(resolve, 0));
  }
}

function waitForPaint(): Promise<void> {
  return waitWhileVisible(resolve => {
    requestAnimationFrame(() => setTimeout(resolve, 0));
    setTimeout(resolve, LONGEST_WAIT_MILLISECONDS);
  });
}

async function waitWhileVisible(start: (resolve: () => void) => void): Promise<void> {
  if (document.visibilityState !== 'visible') {
    return;
  }

  const controller = new AbortController();
  const { signal } = controller;
  await new Promise<void>(resolve => {
    document.addEventListener('visibilitychange', () => resolve(), { signal });
    start(resolve);
  });
  controller.abort();
}
