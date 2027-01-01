import {
  hasImageSignature,
  IMAGE_MAX_BYTES,
  type TaskImage,
  type TaskImageFile,
  toImageType,
} from '@run-my-day/core/task-image';

import {
  type ImageStorageClientInterface,
  toImageKey,
} from '../image-storage/image-storage.domain';
import type { OpenTaskLockServiceInterface } from '../task/open-task-lock.domain';
import type {
  ImageIdClientInterface,
  TaskImageRepositoryInterface,
  TaskImageServiceInput,
  TaskImageServiceInterface,
  TaskImageUpload,
} from './task-image.domain';
import { TaskImageTooLargeError, TaskImageTypeError } from './task-image.error';

const IMAGE_CACHE_CONTROL = 'private, max-age=31536000, immutable';

export class TaskImageService implements TaskImageServiceInterface {
  private readonly openTaskLockService: OpenTaskLockServiceInterface;
  private readonly taskImageRepository: TaskImageRepositoryInterface;
  private readonly imageStorageClient: ImageStorageClientInterface;
  private readonly imageIdClient: ImageIdClientInterface;
  private readonly userId: string;

  constructor({
    signedInUser,
    openTaskLockService,
    taskImageRepository,
    imageStorageClient,
    imageIdClient,
  }: TaskImageServiceInput) {
    this.userId = signedInUser.id;
    this.openTaskLockService = openTaskLockService;
    this.taskImageRepository = taskImageRepository;
    this.imageStorageClient = imageStorageClient;
    this.imageIdClient = imageIdClient;
  }

  async uploadImage({ taskId, image }: TaskImageUpload): Promise<TaskImage> {
    await this.openTaskLockService.lockOpenTask(taskId);

    if (image.size > IMAGE_MAX_BYTES) {
      throw new TaskImageTooLargeError();
    }

    const buffer = await image.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    if (!hasImageSignature(bytes)) {
      throw new TaskImageTypeError();
    }

    const contentType = toImageType(bytes);
    const id = this.imageIdClient.createImageId();
    const storageKey = toImageKey(this.userId, id);
    await this.imageStorageClient.putImage({ key: storageKey, bytes, contentType });
    await this.taskImageRepository.addImage({
      id,
      userId: this.userId,
      taskId,
      storageKey,
      contentType,
    });
    return { id };
  }

  async readImage(id: string): Promise<TaskImageFile> {
    const { storageKey, contentType } = await this.taskImageRepository.findImage(id, this.userId);
    const bytes = await this.imageStorageClient.readImage(storageKey);
    const body = new File([Buffer.from(bytes)], id, { type: contentType });
    return {
      headers: { 'cache-control': IMAGE_CACHE_CONTROL, 'x-content-type-options': 'nosniff' },
      body,
    };
  }
}
