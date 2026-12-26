import type { MediaButtonName, RunNotification } from '@run-my-day/core/media-buttons';

import type { MediaSessionInterface } from '../../../src/media-buttons/media-buttons.domain';

export class MediaSessionFake implements MediaSessionInterface {
  starts = 0;
  offered: MediaButtonName[] = [];
  notification: RunNotification | null = null;
  private onPress: ((button: MediaButtonName) => void) | null = null;

  get isPlaying(): boolean {
    return this.onPress !== null;
  }

  start(onPress: (button: MediaButtonName) => void): () => void {
    this.starts += 1;
    this.onPress = onPress;
    return () => {
      this.onPress = null;
      this.notification = null;
      this.offered = [];
    };
  }

  offerButtons(buttons: MediaButtonName[]): void {
    this.offered = buttons;
  }

  show(notification: RunNotification): void {
    this.notification = notification;
  }

  press(button: MediaButtonName): void {
    if (this.onPress === null) {
      throw new Error('No run uses the media buttons');
    }

    this.onPress(button);
  }
}
