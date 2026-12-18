import { RPC_PATH } from '@run-my-day/core/contract';
import { IMAGE_UPLOAD_MAX_REQUEST_BYTES } from '@run-my-day/core/task-image';
import type { Express, NextFunction, Request, Response } from 'express';

import { REST_PATH } from '../api/api.domain';

const PAYLOAD_TOO_LARGE_STATUS = 413;

const IMAGE_UPLOAD_PATHS = [`${RPC_PATH}/taskImages/upload`, `${REST_PATH}/tasks/:taskId/images`];

export class ImageUploadLimitMiddleware {
  register(app: Express): void {
    app.post(IMAGE_UPLOAD_PATHS, (request, response, next) =>
      this.refuseLargeRequest(request, response, next)
    );
  }

  private refuseLargeRequest(request: Request, response: Response, next: NextFunction): void {
    const length = Number(request.headers['content-length'] ?? 0);

    if (length > IMAGE_UPLOAD_MAX_REQUEST_BYTES) {
      response.status(PAYLOAD_TOO_LARGE_STATUS).json({ error: 'Image too large' });
      return;
    }

    next();
  }
}
