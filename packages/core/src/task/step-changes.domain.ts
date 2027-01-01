import { z } from 'zod';

import {
  type Identified,
  itemIdentityShape,
  itemIdsSchema,
  itemOrderSchema,
} from '../change/item-changes.domain';
import { startSoundChangesSchema } from './start-sound.domain';
import {
  stepGroupRequestSchema,
  stepRequestSchema,
  type StepGroupRequest,
  type StepRequest,
} from './step-request.domain';

const changedGroupSchema = stepGroupRequestSchema
  .omit({ position: true })
  .partial()
  .extend(itemIdentityShape);

const addedStepSchema = stepRequestSchema.extend(itemIdentityShape);

const changedStepSchema = stepRequestSchema
  .omit({ startSounds: true })
  .partial()
  .extend({ ...itemIdentityShape, startSoundChanges: startSoundChangesSchema.optional() });

const groupChangesSchema = z.strictObject({
  added: z.array(stepGroupRequestSchema),
  changed: z.array(changedGroupSchema),
  deletedIds: itemIdsSchema,
});

const stepItemChangesSchema = z.strictObject({
  added: z.array(addedStepSchema),
  changed: z.array(changedStepSchema),
  deletedIds: itemIdsSchema,
});

export const stepChangesSchema = z.strictObject({
  groups: groupChangesSchema,
  steps: stepItemChangesSchema,
  order: itemOrderSchema.optional(),
});

export type StepChanges = z.infer<typeof stepChangesSchema>;

export type StepItemChanges = StepChanges['steps'];

export type ChangedStep = StepItemChanges['changed'][number];

export type IdentifiedStepRequest = StepRequest & Identified;

export interface StepList {
  groups: StepGroupRequest[];
  steps: IdentifiedStepRequest[];
}
