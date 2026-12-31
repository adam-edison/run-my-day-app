import type {
  Playlist,
  PlaylistEntry,
  PlaylistIdRequest,
  PlaylistUpdate,
} from '@run-my-day/core/playlist';
import type { NamedPlaylist } from '@run-my-day/core/run-music';
import { and, eq, inArray } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  NewPlaylist,
  PlaylistRepositoryInput,
  PlaylistRepositoryInterface,
  TrackRepositoryInterface,
} from './playlist.domain';
import { PlaylistNotFoundError } from './playlist.error';
import { playlistEntry } from './playlist-entry.schema';
import { playlist } from './playlist.schema';
import { track, trackColumns } from './track.schema';

const playlistColumns = {
  id: playlist.id,
  createdAt: playlist.createdAt,
  name: playlist.name,
  isArchived: playlist.isArchived,
  order: playlist.order,
};

const entryColumns = {
  id: playlistEntry.id,
  playlistId: playlistEntry.playlistId,
  track: trackColumns,
};

const ENTRIES_PER_INSERT = 1000;

type NewEntryRow = typeof playlistEntry.$inferInsert;

type PlaylistRow = Pick<typeof playlist.$inferSelect, keyof typeof playlistColumns>;

export class PlaylistRepository implements PlaylistRepositoryInterface {
  private readonly transaction: DatabaseTransaction;
  private readonly trackRepository: TrackRepositoryInterface;

  constructor({ databaseTransaction, trackRepository }: PlaylistRepositoryInput) {
    this.transaction = databaseTransaction;
    this.trackRepository = trackRepository;
  }

  async createPlaylist({ operationId, ...values }: NewPlaylist): Promise<Playlist> {
    const [row] = await this.transaction
      .insert(playlist)
      .values({ id: operationId, ...values })
      .returning(playlistColumns);

    if (row === undefined) {
      throw new Error('PostgreSQL returned no playlist after inserting it');
    }

    return toPlaylist(row, []);
  }

  async findPlaylists(userId: string): Promise<Playlist[]> {
    const ownedByUser = eq(playlist.userId, userId);
    const rows = await this.transaction
      .select(playlistColumns)
      .from(playlist)
      .where(ownedByUser)
      .orderBy(playlist.createdAt, playlist.sequence);
    return this.withEntries(rows, userId);
  }

  async getPlaylist({ id }: PlaylistIdRequest, userId: string): Promise<Playlist> {
    const matchesPlaylist = ownedPlaylist(id, userId);
    const rows = await this.transaction
      .select(playlistColumns)
      .from(playlist)
      .where(matchesPlaylist);
    const [found] = await this.withEntries(rows, userId);

    if (found === undefined) {
      throw new PlaylistNotFoundError();
    }

    return found;
  }

  findPlaylistNames(ids: string[], userId: string): Promise<NamedPlaylist[]> {
    const matchesIds = inArray(playlist.id, ids);
    const ownedByUser = eq(playlist.userId, userId);
    const matchesPlaylists = and(matchesIds, ownedByUser);
    const columns = { id: playlist.id, name: playlist.name };
    return this.transaction.select(columns).from(playlist).where(matchesPlaylists);
  }

  async lockPlaylist({ id }: PlaylistIdRequest, userId: string): Promise<void> {
    const matchesPlaylist = ownedPlaylist(id, userId);
    await this.transaction
      .select({ id: playlist.id })
      .from(playlist)
      .where(matchesPlaylist)
      .for('update');
  }

  async updatePlaylist(
    { id, name, order, entries }: PlaylistUpdate,
    userId: string
  ): Promise<void> {
    const matchesPlaylist = ownedPlaylist(id, userId);
    await this.transaction.update(playlist).set({ name, order }).where(matchesPlaylist);
    const belongsToPlaylist = ownedEntries([id], userId);
    await this.transaction.delete(playlistEntry).where(belongsToPlaylist);

    if (entries.length > 0) {
      await this.insertEntries(id, entries, userId);
    }
  }

  async setArchived({ id }: PlaylistIdRequest, isArchived: boolean, userId: string): Promise<void> {
    const matchesPlaylist = ownedPlaylist(id, userId);
    await this.transaction.update(playlist).set({ isArchived }).where(matchesPlaylist);
  }

  private async insertEntries(
    playlistId: string,
    entries: PlaylistEntry[],
    userId: string
  ): Promise<void> {
    const rows = entries.map(({ id, track: values }, position) => ({
      id,
      playlistId,
      position,
      trackId: this.trackRepository.toTrackId(values, userId),
      userId,
    }));

    for (let start = 0; start < entries.length; start += ENTRIES_PER_INSERT) {
      const end = start + ENTRIES_PER_INSERT;
      const pageTracks = entries.slice(start, end).map(entry => entry.track);
      const pageRows = rows.slice(start, end);
      await this.trackRepository.saveTracks(pageTracks, userId);
      await this.insertEntryRows(pageRows);
    }
  }

  private async insertEntryRows(rows: NewEntryRow[]): Promise<void> {
    const keptRows = await this.transaction
      .insert(playlistEntry)
      .values(rows)
      .onConflictDoNothing({ target: playlistEntry.id })
      .returning({ position: playlistEntry.position });
    const keptPositions = keptRows.map(row => row.position);
    const kept = new Set(keptPositions);
    const takenRows = rows.filter(row => !kept.has(row.position));

    if (takenRows.length > 0) {
      const rowsWithNewIds = takenRows.map(row => ({ ...row, id: undefined }));
      await this.transaction.insert(playlistEntry).values(rowsWithNewIds);
    }
  }

  private async withEntries(rows: PlaylistRow[], userId: string): Promise<Playlist[]> {
    if (rows.length === 0) {
      return [];
    }

    const playlistIds = rows.map(row => row.id);
    const belongsToPlaylists = ownedEntries(playlistIds, userId);
    const isTrackOfEntry = eq(track.id, playlistEntry.trackId);
    const entryRows = await this.transaction
      .select(entryColumns)
      .from(playlistEntry)
      .innerJoin(track, isTrackOfEntry)
      .where(belongsToPlaylists)
      .orderBy(playlistEntry.position);
    const entriesByPlaylist = new Map<string, PlaylistEntry[]>();

    for (const { playlistId, ...entry } of entryRows) {
      const entries = entriesByPlaylist.get(playlistId) ?? [];
      entries.push(entry);
      entriesByPlaylist.set(playlistId, entries);
    }

    return rows.map(row => {
      const entries = entriesByPlaylist.get(row.id) ?? [];
      return toPlaylist(row, entries);
    });
  }
}

function toPlaylist({ createdAt, ...row }: PlaylistRow, entries: PlaylistEntry[]): Playlist {
  return { ...row, createdAt: createdAt.toISOString(), entries };
}

function ownedPlaylist(id: string, userId: string) {
  const matchesId = eq(playlist.id, id);
  const ownedByUser = eq(playlist.userId, userId);
  return and(matchesId, ownedByUser);
}

function ownedEntries(playlistIds: string[], userId: string) {
  const belongsToPlaylists = inArray(playlistEntry.playlistId, playlistIds);
  const ownedByUser = eq(playlistEntry.userId, userId);
  return and(belongsToPlaylists, ownedByUser);
}
