import { oc } from '@orpc/contract';
import { z } from 'zod';

import {
  blockChangeRequestSchema,
  blockIdRequestSchema,
  blockListSchema,
  blockSchema,
  createBlockRequestSchema,
  updateBlockRequestSchema,
} from '../block/block.domain';

export const blockContract = {
  create: oc
    .route({ method: 'POST', path: '/blocks', summary: 'Add a block' })
    .input(createBlockRequestSchema)
    .output(blockSchema),
  list: oc
    .route({ method: 'GET', path: '/blocks', summary: 'List the signed-in user’s blocks' })
    .input(z.strictObject({}))
    .output(blockListSchema),
  get: oc
    .route({ method: 'GET', path: '/blocks/{id}', summary: 'Get a block' })
    .input(blockIdRequestSchema)
    .output(blockSchema),
  update: oc
    .route({
      method: 'PATCH',
      path: '/blocks/{id}',
      summary: "Save a block's changed settings and its changed routines and task views",
    })
    .input(updateBlockRequestSchema)
    .output(blockSchema),
  archive: oc
    .route({ method: 'POST', path: '/blocks/{id}/archive', summary: 'Archive a block' })
    .input(blockChangeRequestSchema)
    .output(blockSchema),
  restore: oc
    .route({ method: 'POST', path: '/blocks/{id}/restore', summary: 'Restore an archived block' })
    .input(blockChangeRequestSchema)
    .output(blockSchema),
};
