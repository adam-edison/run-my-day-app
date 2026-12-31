import { z } from 'zod';

import type { BlockScreenLists } from '../block-screen/block-screen.domain';
import type { Routine } from '../routine/routine.domain';
import type { Step, Task } from '../task/task.domain';

export const runSourceSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('routine'), id: z.uuid() }),
  z.strictObject({ type: z.literal('task'), id: z.uuid() }),
  z.strictObject({ type: z.literal('step'), id: z.uuid(), taskId: z.uuid() }),
  z.strictObject({ type: z.literal('block'), id: z.uuid() }),
]);

export type RunSource = z.infer<typeof runSourceSchema>;

export type RunContent =
  | { type: 'routine'; routine: Routine; lists?: BlockScreenLists }
  | { type: 'task'; task: Task }
  | { type: 'step'; task: Task; step: Step };

export type RunContentResult =
  { type: 'loaded'; content: RunContent } | { type: 'rejected'; rejection: string };
