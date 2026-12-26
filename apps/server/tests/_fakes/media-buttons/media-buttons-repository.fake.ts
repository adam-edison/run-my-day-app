import {
  firstMediaButtons,
  type MediaButtons,
  type SaveMediaButtonRequest,
} from '@run-my-day/core/media-buttons';

import type { MediaButtonsRepositoryInterface } from '../../../src/media-buttons/media-buttons.domain';

export class MediaButtonsRepositoryFake implements MediaButtonsRepositoryInterface {
  private readonly buttonsByUser = new Map<string, MediaButtons>();

  async findMediaButtons(userId: string): Promise<MediaButtons> {
    return this.buttonsByUser.get(userId) ?? firstMediaButtons;
  }

  async saveMediaButton(userId: string, { button, action }: SaveMediaButtonRequest): Promise<void> {
    const buttons = await this.findMediaButtons(userId);
    this.buttonsByUser.set(userId, { ...buttons, [button]: action });
  }
}
