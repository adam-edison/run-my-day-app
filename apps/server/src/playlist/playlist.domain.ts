import type {
  CreatePlaylistRequest,
  Playlist,
  PlaylistIdRequest,
  PlaylistTrack,
  PlaylistUpdate,
  UpdatePlaylistRequest,
} from '@run-my-day/core/playlist';

import type { NamedPlaylist } from '@run-my-day/core/run-music';

import type { DerivedIdClientInterface } from '../activity-log/activity-log.domain';
import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';

export interface NewPlaylist extends CreatePlaylistRequest {
  userId: string;
}

export interface PlaylistRepositoryInterface {
  createPlaylist(playlist: NewPlaylist): Promise<Playlist>;
  findPlaylists(userId: string): Promise<Playlist[]>;
  getPlaylist(request: PlaylistIdRequest, userId: string): Promise<Playlist>;
  findPlaylistNames(ids: string[], userId: string): Promise<NamedPlaylist[]>;
  lockPlaylist(request: PlaylistIdRequest, userId: string): Promise<void>;
  updatePlaylist(update: PlaylistUpdate, userId: string): Promise<void>;
  setArchived(request: PlaylistIdRequest, isArchived: boolean, userId: string): Promise<void>;
}

export interface TrackRepositoryInterface {
  saveTracks(tracks: PlaylistTrack[], userId: string): Promise<void>;
  toTrackId(track: PlaylistTrack, userId: string): string;
}

export interface PlaylistServiceInterface {
  createPlaylist(request: CreatePlaylistRequest): Promise<Playlist>;
  findPlaylists(): Promise<Playlist[]>;
  getPlaylist(request: PlaylistIdRequest): Promise<Playlist>;
  updatePlaylist(request: UpdatePlaylistRequest): Promise<Playlist>;
  setArchived(request: PlaylistIdRequest, isArchived: boolean): Promise<Playlist>;
}

export interface TrackRepositoryInput {
  databaseTransaction: DatabaseTransaction;
  derivedIdClient: DerivedIdClientInterface;
}

export interface PlaylistRepositoryInput {
  databaseTransaction: DatabaseTransaction;
  trackRepository: TrackRepositoryInterface;
}

export interface PlaylistServiceInput {
  signedInUser: SignedInUser;
  playlistRepository: PlaylistRepositoryInterface;
}

export interface PlaylistControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
