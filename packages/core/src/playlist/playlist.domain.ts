import { z } from 'zod';

import { changeIdShape } from '../change/change-id.domain';
import { itemIdsSchema, itemOrderSchema } from '../change/item-changes.domain';
import { createRequiredTextSchemas } from '../task/required-text.domain';

const nameSchemas = createRequiredTextSchemas('name');

export const playlistNameSchema = nameSchemas.request;

const tagSchema = z
  .string()
  .min(1)
  .refine(text => !text.includes('\0'), 'Remove the unsupported character from the tag.')
  .nullable();

export const playlistTrackSchema = z.strictObject({
  title: tagSchema,
  artist: tagSchema,
  album: tagSchema,
  lengthInSeconds: z.number().positive(),
  fileName: tagSchema.unwrap(),
});

export const playlistEntrySchema = z.strictObject({ id: z.uuid(), track: playlistTrackSchema });

export const playlistOrderSchema = z.enum(['inOrder', 'shuffle']);

export const playlistSchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  name: nameSchemas.stored,
  isArchived: z.boolean(),
  order: playlistOrderSchema.default('inOrder'),
  entries: z.array(playlistEntrySchema),
});

export const playlistListSchema = z.array(playlistSchema);

export const createPlaylistRequestSchema = z.strictObject({
  name: playlistNameSchema,
  operationId: z.uuid().optional(),
});

export const playlistIdRequestSchema = z.strictObject({ id: z.uuid() });

export const playlistChangeRequestSchema = playlistIdRequestSchema.extend(changeIdShape);

export const updatePlaylistRequestSchema = playlistChangeRequestSchema.extend({
  name: playlistNameSchema.optional(),
  order: playlistOrderSchema.optional(),
  entryChanges: z
    .strictObject({
      added: z.array(playlistEntrySchema),
      deletedIds: itemIdsSchema,
      order: itemOrderSchema.optional(),
    })
    .optional(),
});

export type PlaylistTrack = z.infer<typeof playlistTrackSchema>;

export type PlaylistEntry = z.infer<typeof playlistEntrySchema>;

export type PlaylistOrder = z.infer<typeof playlistOrderSchema>;

export type Playlist = z.infer<typeof playlistSchema>;

export type CreatePlaylistRequest = z.infer<typeof createPlaylistRequestSchema>;

export type PlaylistIdRequest = z.infer<typeof playlistIdRequestSchema>;

export type PlaylistChangeRequest = z.infer<typeof playlistChangeRequestSchema>;

export type UpdatePlaylistRequest = z.infer<typeof updatePlaylistRequestSchema>;

export type PlaylistUpdate = Pick<Playlist, 'id' | 'name' | 'order' | 'entries'>;

export type PlaylistUpdateResult =
  | { type: 'update'; update: PlaylistUpdate }
  | { type: 'refused'; rejection: 'notFound' | 'playlistLocked' };

export type PlaylistCreateRejection = 'invalidName' | 'unauthorized' | 'forbidden';

export type PlaylistRejection = PlaylistCreateRejection | 'notFound' | 'playlistLocked';

interface PlaylistRefusal {
  type: 'rejected';
  rejection: PlaylistRejection;
}

export type CreatePlaylistResult =
  | { type: 'created'; playlist: Playlist }
  | { type: 'rejected'; rejection: PlaylistCreateRejection };

export type LoadPlaylistResult = { type: 'loaded'; playlist: Playlist } | PlaylistRefusal;

export type SavePlaylistResult = { type: 'saved'; playlist: Playlist } | PlaylistRefusal;

export interface PlaylistApiInterface {
  listPlaylists(signal: AbortSignal): Promise<Playlist[]>;
  createPlaylist(
    request: CreatePlaylistRequest,
    signal: AbortSignal
  ): Promise<CreatePlaylistResult>;
  getPlaylist(request: PlaylistIdRequest, signal: AbortSignal): Promise<LoadPlaylistResult>;
  savePlaylist(request: UpdatePlaylistRequest, signal: AbortSignal): Promise<SavePlaylistResult>;
  archivePlaylist(request: PlaylistChangeRequest, signal: AbortSignal): Promise<SavePlaylistResult>;
  restorePlaylist(request: PlaylistChangeRequest, signal: AbortSignal): Promise<SavePlaylistResult>;
}
