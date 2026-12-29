import { z } from 'zod';

import type { CatalogTrack } from '../music-library/music-library.domain';
import { type PlaylistTrack, playlistTrackSchema } from '../playlist/playlist.domain';
import type { TrackFileScan } from '../track-file/track-file.domain';

export const trackPlaySchema = z.strictObject({
  id: z.uuid(),
  playedAt: z.iso.datetime(),
  track: playlistTrackSchema,
});

const playedTrackSchema = z.strictObject({
  track: playlistTrackSchema,
  playCount: z.int().positive(),
  lastPlayedAt: z.iso.datetime(),
});

export const playedTrackListSchema = z.array(playedTrackSchema);

export type TrackPlay = z.infer<typeof trackPlaySchema>;

export type PlayedTrack = z.infer<typeof playedTrackSchema>;

export interface FilePlays {
  playCount: number;
  lastPlayedAt: string | null;
}

export interface FilePlaysInput extends TrackFileScan {
  file: CatalogTrack;
  playedTracks: PlayedTrack[];
  earlierDetails: PlaylistTrack[];
}

export interface TrackPlayRecorderInterface {
  recordPlay(track: PlaylistTrack): Promise<void>;
}

export interface FilePlaysInterface {
  readFilePlays(file: CatalogTrack): Promise<FilePlays>;
}

export type FilePlaysEvent =
  { type: 'refreshed' } | { type: 'loaded'; plays: FilePlays } | { type: 'loadFailed' };

export interface FilePlaysMachineTypes {
  context: { plays: FilePlays | null };
  events: FilePlaysEvent;
}

export interface EarlierTrackDetails {
  details: PlaylistTrack;
  earlierDetails: PlaylistTrack[];
}

export interface ChangedFile {
  before: CatalogTrack;
  after: CatalogTrack;
}

export interface CatalogChange {
  before: CatalogTrack[];
  after: CatalogTrack[];
  saved: EarlierTrackDetails[];
}
