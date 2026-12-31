import { oc } from '@orpc/contract';
import { z } from 'zod';

import { saveDefaultSoundRequestSchema } from '../announcement/default-sound.domain';

export const defaultSoundContract = {
  save: oc
    .route({
      method: 'PUT',
      path: '/settings/default-sound',
      summary: 'Save the default sound or its volume',
    })
    .input(saveDefaultSoundRequestSchema)
    .output(z.strictObject({})),
};
