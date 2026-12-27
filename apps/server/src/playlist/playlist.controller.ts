import { ORPCError } from '@orpc/server';

import { resolveApiResult } from '../api/api.domain';
import type { PlaylistControllerInput } from './playlist.domain';
import { PlaylistArchivedError, PlaylistNotFoundError } from './playlist.error';

export class PlaylistController {
  readonly routes;

  constructor(input: PlaylistControllerInput) {
    this.routes = this.createRoutes(input);
  }

  private createRoutes({ userTransactionMiddleware }: PlaylistControllerInput) {
    const { playlists } = userTransactionMiddleware.signedInApi;
    return {
      create: playlists.create.handler(({ context, input }) => {
        const { appliedChangeService, playlistService } = context.scope.cradle;
        const result = appliedChangeService.applyOnce({
          changeId: input.operationId,
          apply: () => playlistService.createPlaylist(input),
          readApplied: () => playlistService.getPlaylist({ id: input.operationId ?? '' }),
        });
        return resolveApiResult(result, toPlaylistApiError);
      }),
      list: playlists.list.handler(({ context }) =>
        context.scope.cradle.playlistService.findPlaylists()
      ),
      get: playlists.get.handler(({ context, input }) => {
        const result = context.scope.cradle.playlistService.getPlaylist(input);
        return resolveApiResult(result, toPlaylistApiError);
      }),
      update: playlists.update.handler(({ context, input }) => {
        const { appliedChangeService, playlistService } = context.scope.cradle;
        const result = appliedChangeService.applyOnce({
          changeId: input.changeId,
          apply: () => playlistService.updatePlaylist(input),
          readApplied: () => playlistService.getPlaylist({ id: input.id }),
        });
        return resolveApiResult(result, toPlaylistApiError);
      }),
      archive: playlists.archive.handler(({ context, input }) => {
        const { appliedChangeService, playlistService } = context.scope.cradle;
        const result = appliedChangeService.applyOnce({
          changeId: input.changeId,
          apply: () => playlistService.setArchived(input, true),
          readApplied: () => playlistService.getPlaylist({ id: input.id }),
        });
        return resolveApiResult(result, toPlaylistApiError);
      }),
      restore: playlists.restore.handler(({ context, input }) => {
        const { appliedChangeService, playlistService } = context.scope.cradle;
        const result = appliedChangeService.applyOnce({
          changeId: input.changeId,
          apply: () => playlistService.setArchived(input, false),
          readApplied: () => playlistService.getPlaylist({ id: input.id }),
        });
        return resolveApiResult(result, toPlaylistApiError);
      }),
    };
  }
}

function toPlaylistApiError(error: unknown): unknown {
  if (error instanceof PlaylistNotFoundError) {
    return new ORPCError('NOT_FOUND');
  }

  if (error instanceof PlaylistArchivedError) {
    return new ORPCError('LOCKED', { status: 423, message: error.message });
  }

  return error;
}
