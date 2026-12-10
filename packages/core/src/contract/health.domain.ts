import { z } from 'zod';

export const healthOutputSchema = z.strictObject({
  status: z.literal('ok'),
  version: z.string(),
});

export type HealthReport = z.infer<typeof healthOutputSchema>;
