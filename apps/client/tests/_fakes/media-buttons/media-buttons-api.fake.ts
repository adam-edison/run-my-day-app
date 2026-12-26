import {
  firstMediaButtons,
  type MediaButtons,
  type SaveMediaButtonRequest,
} from '@run-my-day/core/media-buttons';
import type { MediaButtonsApiInterface } from '@run-my-day/core/media-buttons-screen';

export class MediaButtonsApiFake implements MediaButtonsApiInterface {
  isFailing = false;
  private buttons: MediaButtons;

  constructor(buttons: Partial<MediaButtons> = {}) {
    this.buttons = { ...firstMediaButtons, ...buttons };
  }

  async readMediaButtons(): Promise<MediaButtons> {
    this.failWhenAsked();
    return this.buttons;
  }

  async saveMediaButton({ button, action }: SaveMediaButtonRequest): Promise<MediaButtons> {
    this.failWhenAsked();
    this.buttons = { ...this.buttons, [button]: action };
    return this.buttons;
  }

  private failWhenAsked(): void {
    if (this.isFailing) {
      throw new Error('The server did not answer');
    }
  }
}
