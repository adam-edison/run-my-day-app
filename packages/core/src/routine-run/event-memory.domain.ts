import { z } from 'zod';

import { blockPlaySchema } from '../block-run/block-plan.domain';

const eventIdSchema = z.string();

const keptBlockSchema = z.strictObject({
  eventId: eventIdSchema,
  blockId: z.string(),
  blockName: z.string(),
  endsAt: z.int(),
  runId: z.string(),
  state: z.enum(['going', 'finished', 'cutOff']),
  hasRun: z.boolean(),
  play: blockPlaySchema,
});

export const eventMemorySchema = z.strictObject({
  blocks: z.array(keptBlockSchema),
  toldEventIds: z.array(eventIdSchema),
});

export type KeptBlock = z.infer<typeof keptBlockSchema>;

export type EventMemory = z.infer<typeof eventMemorySchema>;
