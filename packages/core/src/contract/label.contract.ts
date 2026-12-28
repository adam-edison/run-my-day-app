import { oc } from '@orpc/contract';
import { z } from 'zod';

import {
  createLabelRequestSchema,
  deleteLabelRequestSchema,
  labelListSchema,
  moveLabelRequestSchema,
  updateLabelRequestSchema,
} from '../label/label.domain';

export const labelContract = {
  create: oc
    .route({ method: 'POST', path: '/labels', summary: 'Add a category or a tag' })
    .input(createLabelRequestSchema)
    .output(z.strictObject({})),
  list: oc
    .route({
      method: 'GET',
      path: '/labels',
      summary: 'List the signed-in user’s categories and tags in their order',
    })
    .input(z.strictObject({}))
    .output(labelListSchema),
  update: oc
    .route({
      method: 'PATCH',
      path: '/labels/{id}',
      summary: 'Save the changed name or color of a category or a tag',
    })
    .input(updateLabelRequestSchema)
    .output(z.strictObject({})),
  move: oc
    .route({
      method: 'POST',
      path: '/labels/{id}/move',
      summary: 'Move a category or a tag to another place',
    })
    .input(moveLabelRequestSchema)
    .output(z.strictObject({})),
  delete: oc
    .route({ method: 'DELETE', path: '/labels/{id}', summary: 'Delete a category or a tag' })
    .input(deleteLabelRequestSchema)
    .output(z.strictObject({})),
};
