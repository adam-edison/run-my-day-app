import { imageTypeSchema } from '@run-my-day/core/task-image';
import { and, eq } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  NewTaskImage,
  StoredTaskImage,
  TaskImageRepositoryInput,
  TaskImageRepositoryInterface,
} from './task-image.domain';
import { TaskImageNotFoundError } from './task-image.error';
import { taskImage } from './task-image.schema';

export class TaskImageRepository implements TaskImageRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: TaskImageRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async addImage(image: NewTaskImage): Promise<void> {
    await this.transaction.insert(taskImage).values(image);
  }

  async findImage(id: string, userId: string): Promise<StoredTaskImage> {
    const isImage = eq(taskImage.id, id);
    const isOwned = eq(taskImage.userId, userId);
    const ownedImage = and(isImage, isOwned);
    const [row] = await this.transaction
      .select({ storageKey: taskImage.storageKey, contentType: taskImage.contentType })
      .from(taskImage)
      .where(ownedImage);

    if (row === undefined) {
      throw new TaskImageNotFoundError();
    }

    return { storageKey: row.storageKey, contentType: imageTypeSchema.parse(row.contentType) };
  }
}
