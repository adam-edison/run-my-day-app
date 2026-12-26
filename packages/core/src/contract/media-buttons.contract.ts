import { oc } from '@orpc/contract';

import {
  mediaButtonsSchema,
  saveMediaButtonRequestSchema,
} from '../media-buttons/media-buttons.domain';

export const mediaButtonsContract = {
  save: oc
    .route({
      method: 'PUT',
      path: '/settings/media-buttons',
      summary: 'Save what one media button does during a run',
    })
    .input(saveMediaButtonRequestSchema)
    .output(mediaButtonsSchema),
};
