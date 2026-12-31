import { z } from 'zod';

import {
  type BlockLists,
  blockPlanSchema,
  blockProgressSchema,
} from '../block-run/block-plan.domain';

const momentSchema = z.int();

export const runBlockSchema = z.strictObject({
  eventId: z.string().nullable(),
  endsAt: momentSchema.nullable(),
  bufferMinutes: z.int().nonnegative(),
  isRestart: z.boolean(),
  plan: blockPlanSchema,
  progress: blockProgressSchema,
  opened: blockProgressSchema,
});

export const nextBlockSchema = z.strictObject({ name: z.string(), startsAt: momentSchema });

type RunBlock = z.infer<typeof runBlockSchema>;

export type NextBlock = z.infer<typeof nextBlockSchema>;

export type PlayableLists = Omit<BlockLists, 'now'>;

export interface CalendarOutlook {
  nextBlock: NextBlock | null;
  endsAt: number | null;
  lists: PlayableLists | null;
}

export interface BlockStepEnd {
  realSeconds: number;
  endedAt: number;
}

export interface BlockContents {
  block: RunBlock | null;
  blockLists: PlayableLists | null;
}
