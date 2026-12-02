import { oc } from '@orpc/contract';
import { z } from 'zod';

export const healthInputSchema = z.strictObject({});

export const healthOutputSchema = z.strictObject({
  status: z.literal('ok'),
  version: z.string(),
});

export type HealthReport = z.infer<typeof healthOutputSchema>;

export const healthContract = oc
  .route({ method: 'GET', path: '/health', summary: 'Report that the server is running' })
  .input(healthInputSchema)
  .output(healthOutputSchema);
