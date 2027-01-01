import { z } from 'zod';

import { defaultSoundNameSchema } from '../announcement/default-sound.domain';
import { itemIdentityShape, itemIdsSchema, itemOrderSchema } from '../change/item-changes.domain';
import { playlistTrackSchema } from '../playlist/playlist.domain';

export const startSoundSchema = z.discriminatedUnion('type', [
  z.strictObject({ ...itemIdentityShape, type: z.literal('announcement') }),
  z.strictObject({ ...itemIdentityShape, type: z.literal('vibration') }),
  z.strictObject({
    ...itemIdentityShape,
    type: z.literal('builtInSound'),
    name: defaultSoundNameSchema,
  }),
  z.strictObject({ ...itemIdentityShape, type: z.literal('ownSound'), ownSoundId: z.uuid() }),
  z.strictObject({ ...itemIdentityShape, type: z.literal('track'), track: playlistTrackSchema }),
]);

export const startSoundListSchema = z
  .array(startSoundSchema)
  .refine(
    sounds => sounds.filter(({ type }) => type === 'announcement').length <= 1,
    'A step says its announcement at most once.'
  );

export const startSoundChangesSchema = z.strictObject({
  added: startSoundListSchema,
  deletedIds: itemIdsSchema,
  order: itemOrderSchema.optional(),
});

export type StartSound = z.infer<typeof startSoundSchema>;

export type AddedSound = Exclude<StartSound, { type: 'announcement' }>;

export type StartSoundChanges = z.infer<typeof startSoundChangesSchema>;

export interface StartSoundSettings {
  startSounds?: StartSound[] | undefined;
}
