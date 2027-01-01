import { z } from 'zod';

import { changeIdShape } from '../change/change-id.domain';
import { itemIdsSchema, itemOrderSchema } from '../change/item-changes.domain';
import { createRequiredTextSchemas } from '../task/required-text.domain';
import { maxTimeSpentSeconds } from '../task/step-limits.domain';

const nameSchemas = createRequiredTextSchemas('name');

export const maxBufferMinutes = 240;

export const sleepBlock = { id: '5c1ee9b0-7a1d-4e0c-8f52-0d6b3a94c7e1', name: 'Sleep' };

export const blockNameSchema = nameSchemas.request;

export const bufferMinutesSchema = z.int().min(0).max(maxBufferMinutes);

const announcementFields = {
  announcesStart: z.boolean().optional(),
  announcesOverbooked: z.boolean().optional(),
  announcesWarning: z.boolean().optional(),
  announcesEnd: z.boolean().optional(),
  warningSeconds: z.int().positive().max(maxTimeSpentSeconds).optional(),
};

const routineEntrySchema = z.strictObject({ id: z.uuid(), routineId: z.uuid() });

const viewEntrySchema = z.strictObject({ id: z.uuid(), taskViewId: z.uuid() });

export const blockEntrySchema = z.union([routineEntrySchema, viewEntrySchema]);

export const blockSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  name: nameSchemas.stored,
  isArchived: z.boolean(),
  bufferMinutes: bufferMinutesSchema,
  isRepeating: z.boolean(),
  ...announcementFields,
  entries: z.array(blockEntrySchema),
});

export const blockListSchema = z.array(blockSchema);

export const createBlockRequestSchema = z.strictObject({
  name: blockNameSchema,
  operationId: z.uuid().optional(),
});

export const blockIdRequestSchema = z.strictObject({ id: z.uuid() });

export const blockChangeRequestSchema = blockIdRequestSchema.extend(changeIdShape);

export const updateBlockRequestSchema = blockChangeRequestSchema.extend({
  name: blockNameSchema.optional(),
  bufferMinutes: bufferMinutesSchema.optional(),
  isRepeating: z.boolean().optional(),
  ...announcementFields,
  entryChanges: z
    .strictObject({
      added: z.array(blockEntrySchema),
      deletedIds: itemIdsSchema,
      order: itemOrderSchema.optional(),
    })
    .optional(),
});

export type BlockEntry = z.infer<typeof blockEntrySchema>;

export type Block = z.infer<typeof blockSchema>;

export type BlockAnnouncements = Pick<Block, keyof typeof announcementFields>;

export type ChosenBlockAnnouncements = {
  [Setting in keyof BlockAnnouncements]-?: NonNullable<BlockAnnouncements[Setting]>;
};

export type CreateBlockRequest = z.infer<typeof createBlockRequestSchema>;

export type BlockIdRequest = z.infer<typeof blockIdRequestSchema>;

export type BlockChangeRequest = z.infer<typeof blockChangeRequestSchema>;

export type UpdateBlockRequest = z.infer<typeof updateBlockRequestSchema>;

export type BlockEntryChanges = NonNullable<UpdateBlockRequest['entryChanges']>;

export type BlockUpdate = Omit<Block, 'createdAt' | 'isArchived' | keyof BlockAnnouncements> &
  ChosenBlockAnnouncements;

export interface NamedBlock {
  id?: string;
  name: string;
}

export type BlockRejection =
  'invalidBlock' | 'nameTaken' | 'notFound' | 'blockLocked' | 'unauthorized' | 'forbidden';

export interface BlockNameRefusal {
  rejection: 'nameTaken';
  takenName: string;
}

export type BlockRefusal = { rejection: 'notFound' | 'blockLocked' } | BlockNameRefusal;

export type BlockUpdateResult =
  { type: 'update'; update: BlockUpdate } | { type: 'refused'; refusal: BlockRefusal };

interface BlockRejected {
  type: 'rejected';
  rejection: BlockRejection;
  takenName?: string;
}

export type CreateBlockResult = { type: 'created'; block: Block } | BlockRejected;

export type LoadBlockResult = { type: 'loaded'; block: Block } | BlockRejected;

export type SaveBlockResult = { type: 'saved'; block: Block } | BlockRejected;

export interface BlockApiInterface {
  listBlocks(signal: AbortSignal): Promise<Block[]>;
  createBlock(request: CreateBlockRequest, signal: AbortSignal): Promise<CreateBlockResult>;
  getBlock(request: BlockIdRequest, signal: AbortSignal): Promise<LoadBlockResult>;
  saveBlock(request: UpdateBlockRequest, signal: AbortSignal): Promise<SaveBlockResult>;
  archiveBlock(request: BlockChangeRequest, signal: AbortSignal): Promise<SaveBlockResult>;
  restoreBlock(request: BlockChangeRequest, signal: AbortSignal): Promise<SaveBlockResult>;
}
