import type { ImageType, TaskImage, TaskImageFile } from '@run-my-day/core/task-image';

import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { ImageStorageClientInterface } from '../image-storage/image-storage.domain';
import type { OpenTaskLockServiceInterface } from '../task/open-task-lock.domain';

export interface NewTaskImage {
  id: string;
  userId: string;
  taskId: string;
  storageKey: string;
  contentType: ImageType;
}

export interface StoredTaskImage {
  storageKey: string;
  contentType: ImageType;
}

export interface TaskImageUpload {
  taskId: string;
  image: File;
}

export interface ImageIdClientInterface {
  createImageId(): string;
}

export interface TaskImageRepositoryInterface {
  addImage(image: NewTaskImage): Promise<void>;
  findImage(id: string, userId: string): Promise<StoredTaskImage>;
}

export interface TaskImageServiceInterface {
  uploadImage(upload: TaskImageUpload): Promise<TaskImage>;
  readImage(id: string): Promise<TaskImageFile>;
}

export interface TaskImageRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface TaskImageServiceInput {
  signedInUser: SignedInUser;
  openTaskLockService: OpenTaskLockServiceInterface;
  taskImageRepository: TaskImageRepositoryInterface;
  imageStorageClient: ImageStorageClientInterface;
  imageIdClient: ImageIdClientInterface;
}

export interface TaskImageControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
