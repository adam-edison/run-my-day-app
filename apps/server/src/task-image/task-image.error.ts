import { IMAGE_MAX_MEGABYTES } from '@run-my-day/core/task-image';

export class TaskImageNotFoundError extends Error {
  constructor() {
    super('Image not found');
    this.name = 'TaskImageNotFoundError';
  }
}

export class TaskImageTypeError extends Error {
  constructor() {
    super('Choose a JPEG or PNG image.');
    this.name = 'TaskImageTypeError';
  }
}

export class TaskImageTooLargeError extends Error {
  constructor() {
    super(`This image is larger than ${IMAGE_MAX_MEGABYTES} MB.`);
    this.name = 'TaskImageTooLargeError';
  }
}
