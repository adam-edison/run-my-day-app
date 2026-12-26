import type { MediaSessionInterface } from '../media-buttons.domain';

export class MediaSessionClient implements MediaSessionInterface {
  start(): () => void {
    return () => undefined;
  }

  offerButtons(): void {}

  show(): void {}
}
