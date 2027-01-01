import { z } from 'zod';

import { changeIdShape } from '../change/change-id.domain';
import { createRequiredTextSchemas } from '../task/required-text.domain';

const nameSchemas = createRequiredTextSchemas('name');

export const ownSoundSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  name: nameSchemas.stored,
});

export const ownSoundListSchema = z.array(ownSoundSchema);

const ownSoundIdRequestSchema = z.strictObject({ id: z.uuid() });

export const createOwnSoundRequestSchema = z.strictObject({
  name: nameSchemas.request,
  operationId: z.uuid(),
});

export const renameOwnSoundRequestSchema = ownSoundIdRequestSchema.extend({
  name: nameSchemas.request,
  ...changeIdShape,
});

export const deleteOwnSoundRequestSchema = ownSoundIdRequestSchema.extend(changeIdShape);

export type OwnSound = z.infer<typeof ownSoundSchema>;

export interface SoundFileNames {
  title: string | undefined;
  fileName: string;
}

export type CreateOwnSoundRequest = z.infer<typeof createOwnSoundRequestSchema>;

export type RenameOwnSoundRequest = z.infer<typeof renameOwnSoundRequestSchema>;

export type DeleteOwnSoundRequest = z.infer<typeof deleteOwnSoundRequestSchema>;

export type OwnSoundRejection = 'invalidName' | 'notFound';

export type SaveOwnSoundResult =
  { type: 'saved'; ownSound: OwnSound } | { type: 'rejected'; rejection: OwnSoundRejection };
