import { oc } from '@orpc/contract';
import { z } from 'zod';

import { healthOutputSchema } from './health.domain';

const healthInputSchema = z.strictObject({});

export const healthContract = oc
  .route({ method: 'GET', path: '/health', summary: 'Report that the server is running' })
  .input(healthInputSchema)
  .output(healthOutputSchema);
