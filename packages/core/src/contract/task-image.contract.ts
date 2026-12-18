import { oc } from '@orpc/contract';

import {
  taskImageFileSchema,
  taskImageIdRequestSchema,
  taskImageSchema,
  uploadTaskImageRequestSchema,
} from '../task-image/task-image.domain';

export const taskImageContract = {
  upload: oc
    .route({
      method: 'POST',
      path: '/tasks/{taskId}/images',
      summary: 'Upload a JPEG or PNG image for a task’s notes or comments',
    })
    .input(uploadTaskImageRequestSchema)
    .output(taskImageSchema),
  read: oc
    .route({
      method: 'GET',
      path: '/images/{id}',
      summary: 'Read an image of one of your tasks',
      outputStructure: 'detailed',
    })
    .input(taskImageIdRequestSchema)
    .output(taskImageFileSchema),
};
