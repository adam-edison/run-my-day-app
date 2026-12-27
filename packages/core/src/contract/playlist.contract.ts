import { oc } from '@orpc/contract';
import { z } from 'zod';

import {
  createPlaylistRequestSchema,
  playlistChangeRequestSchema,
  playlistIdRequestSchema,
  playlistListSchema,
  playlistSchema,
  updatePlaylistRequestSchema,
} from '../playlist/playlist.domain';

export const playlistContract = {
  create: oc
    .route({ method: 'POST', path: '/playlists', summary: 'Add a playlist' })
    .input(createPlaylistRequestSchema)
    .output(playlistSchema),
  list: oc
    .route({ method: 'GET', path: '/playlists', summary: 'List the signed-in user’s playlists' })
    .input(z.strictObject({}))
    .output(playlistListSchema),
  get: oc
    .route({ method: 'GET', path: '/playlists/{id}', summary: 'Get a playlist' })
    .input(playlistIdRequestSchema)
    .output(playlistSchema),
  update: oc
    .route({
      method: 'PATCH',
      path: '/playlists/{id}',
      summary: "Save a playlist's changed name and its changed tracks",
    })
    .input(updatePlaylistRequestSchema)
    .output(playlistSchema),
  archive: oc
    .route({ method: 'POST', path: '/playlists/{id}/archive', summary: 'Archive a playlist' })
    .input(playlistChangeRequestSchema)
    .output(playlistSchema),
  restore: oc
    .route({
      method: 'POST',
      path: '/playlists/{id}/restore',
      summary: 'Restore an archived playlist',
    })
    .input(playlistChangeRequestSchema)
    .output(playlistSchema),
};
