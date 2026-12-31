import type { ScreenPaintInterface } from '../screen-paint.domain';

export class ScreenPaintClient implements ScreenPaintInterface {
  whenPainted(): Promise<void> {
    return Promise.resolve();
  }

  whenSaved(): Promise<void> {
    return Promise.resolve();
  }
}
