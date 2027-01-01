import { oc } from '@orpc/contract';
import { z } from 'zod';

import {
  createOwnSoundRequestSchema,
  deleteOwnSoundRequestSchema,
  renameOwnSoundRequestSchema,
} from '../own-sound/own-sound.domain';

export const ownSoundContract = {
  create: oc
    .route({ method: 'POST', path: '/own-sounds', summary: 'Add the name of a sound of your own' })
    .input(createOwnSoundRequestSchema)
    .output(z.strictObject({})),
  rename: oc
    .route({
      method: 'PATCH',
      path: '/own-sounds/{id}',
      summary: 'Save the changed name of a sound of your own',
    })
    .input(renameOwnSoundRequestSchema)
    .output(z.strictObject({})),
  delete: oc
    .route({
      method: 'DELETE',
      path: '/own-sounds/{id}',
      summary: 'Remove a sound of your own, also from each step that plays it',
    })
    .input(deleteOwnSoundRequestSchema)
    .output(z.strictObject({})),
};
