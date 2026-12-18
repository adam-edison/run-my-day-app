import type {
  ImageUploadRejection,
  TaskImageApiInterface,
  UploadImageResult,
  UploadTaskImageRequest,
} from '@run-my-day/core/task-image';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { toRejection } from '../../server-connection/server-connection.error';
import type { TaskImageApiClientInput } from '../task-image.domain';

const REJECTION_BY_CODE: Partial<Record<string, ImageUploadRejection>> = {
  UNSUPPORTED_MEDIA_TYPE: 'wrongType',
  PAYLOAD_TOO_LARGE: 'tooLarge',
  LOCKED: 'taskLocked',
  NOT_FOUND: 'notFound',
  UNAUTHORIZED: 'unauthorized',
};

export class TaskImageApiClient implements TaskImageApiInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: TaskImageApiClientInput) {
    this.serverConnection = serverConnection;
  }

  async uploadImage(
    request: UploadTaskImageRequest,
    signal: AbortSignal
  ): Promise<UploadImageResult> {
    try {
      const image = await this.serverConnection.rpc.taskImages.upload(request, { signal });
      return { type: 'uploaded', image };
    } catch (error) {
      return toRejection(error, REJECTION_BY_CODE);
    }
  }
}
