import { ORPCError } from '@orpc/server';

import { resolveApiResult } from '../api/api.domain';
import { TaskLockedError, TaskNotFoundError } from '../task/task.error';
import type { TaskImageControllerInput } from './task-image.domain';
import {
  TaskImageNotFoundError,
  TaskImageTooLargeError,
  TaskImageTypeError,
} from './task-image.error';

export class TaskImageController {
  readonly routes;

  constructor(input: TaskImageControllerInput) {
    this.routes = this.createRoutes(input);
  }

  private createRoutes({ userTransactionMiddleware }: TaskImageControllerInput) {
    const { taskImages } = userTransactionMiddleware.signedInApi;
    return {
      upload: taskImages.upload.handler(({ context, input }) => {
        const result = context.scope.cradle.taskImageService.uploadImage(input);
        return resolveApiResult(result, toTaskImageApiError);
      }),
      read: taskImages.read.handler(({ context, input }) => {
        const result = context.scope.cradle.taskImageService.readImage(input.id);
        return resolveApiResult(result, toTaskImageApiError);
      }),
    };
  }
}

function toTaskImageApiError(error: unknown): unknown {
  if (error instanceof TaskLockedError) {
    return new ORPCError('LOCKED', { status: 423, message: error.message });
  }

  if (error instanceof TaskImageTooLargeError) {
    return new ORPCError('PAYLOAD_TOO_LARGE', { status: 413, message: error.message });
  }

  if (error instanceof TaskImageTypeError) {
    return new ORPCError('UNSUPPORTED_MEDIA_TYPE', { status: 415, message: error.message });
  }

  const isNotFound = error instanceof TaskNotFoundError || error instanceof TaskImageNotFoundError;
  return isNotFound ? new ORPCError('NOT_FOUND') : error;
}
