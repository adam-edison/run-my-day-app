import {
  firstMediaButtons,
  mediaActionSchema,
  type MediaButtons,
  type SaveMediaButtonRequest,
} from '@run-my-day/core/media-buttons';
import { eq } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import { mediaButton } from './media-button.schema';
import type {
  MediaButtonsRepositoryInput,
  MediaButtonsRepositoryInterface,
} from './media-buttons.domain';

export class MediaButtonsRepository implements MediaButtonsRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: MediaButtonsRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async findMediaButtons(userId: string): Promise<MediaButtons> {
    const ownedByUser = eq(mediaButton.userId, userId);
    const rows = await this.transaction
      .select({ button: mediaButton.button, action: mediaButton.action })
      .from(mediaButton)
      .where(ownedByUser);
    const saved = rows.map(row => [row.button, mediaActionSchema.parse(row.action)] as const);
    return { ...firstMediaButtons, ...Object.fromEntries(saved) };
  }

  async saveMediaButton(userId: string, { button, action }: SaveMediaButtonRequest): Promise<void> {
    await this.transaction
      .insert(mediaButton)
      .values({ userId, button, action })
      .onConflictDoUpdate({ target: [mediaButton.userId, mediaButton.button], set: { action } });
  }
}
