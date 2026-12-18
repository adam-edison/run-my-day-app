import type {
  NewTaskImage,
  StoredTaskImage,
  TaskImageRepositoryInterface,
} from '../../../src/task-image/task-image.domain';
import { TaskImageNotFoundError } from '../../../src/task-image/task-image.error';

export class TaskImageRepositoryFake implements TaskImageRepositoryInterface {
  readonly images: NewTaskImage[] = [];

  async addImage(image: NewTaskImage): Promise<void> {
    this.images.push(image);
  }

  async findImage(id: string, userId: string): Promise<StoredTaskImage> {
    const image = this.images.find(saved => saved.id === id && saved.userId === userId);

    if (image === undefined) {
      throw new TaskImageNotFoundError();
    }

    return { storageKey: image.storageKey, contentType: image.contentType };
  }
}
