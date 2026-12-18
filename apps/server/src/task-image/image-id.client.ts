import { randomUUID } from 'node:crypto';

import type { ImageIdClientInterface } from './task-image.domain';

export class ImageIdClient implements ImageIdClientInterface {
  createImageId(): string {
    return randomUUID();
  }
}
