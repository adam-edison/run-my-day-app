import { oc } from '@orpc/contract';
import { z } from 'zod';

import { trackPlaySchema } from '../track-play/track-play.domain';

export const trackPlayContract = {
  record: oc
    .route({ method: 'POST', path: '/track-plays', summary: 'Record one play of a track' })
    .input(trackPlaySchema)
    .output(z.strictObject({})),
};
