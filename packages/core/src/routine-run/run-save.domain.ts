import { z } from 'zod';

import { interruptStepRequestSchema, setStepReadyRequestSchema } from '../task/task-change.domain';
import { markStepDoneRequestSchema } from '../task/task-request.domain';

const doneStepSaveSchema = z.strictObject({
  type: z.literal('markStepDone').optional(),
  request: markStepDoneRequestSchema,
  stepTitle: z.string(),
});

export const stepSaveSchema = z.union([
  doneStepSaveSchema,
  z.strictObject({
    type: z.literal('interruptStep'),
    request: interruptStepRequestSchema,
    stepTitle: z.string(),
  }),
  z.strictObject({
    type: z.literal('setStepReady'),
    request: setStepReadyRequestSchema,
    stepTitle: z.string(),
  }),
]);

export type DoneStepSave = z.infer<typeof doneStepSaveSchema>;

export type StepSave = z.infer<typeof stepSaveSchema>;

export type SaveNoteReason = 'deleted' | 'taskEnded' | 'refused' | 'unconfirmed';

export interface SaveNote {
  stepTitle: string;
  reason: SaveNoteReason;
}
