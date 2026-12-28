import { z } from 'zod';

export type MusicFolderProblem = 'notFound' | 'noAccess';

export interface PickedMusicFolder {
  id: string;
  name: string;
}

export interface MusicFolder extends PickedMusicFolder {
  problem: MusicFolderProblem | null;
}

export interface ReadFileTags {
  title?: string;
  artist?: string;
  album?: string;
  albumArtist?: string;
  discNumber?: number;
  trackNumber?: number;
  genres?: string[];
  year?: number;
  bpm?: number;
  key?: string;
  language?: string;
  mood?: string;
  lengthInSeconds?: number;
}

export interface ScannedTrack {
  folderId: string;
  path: string;
  title: string | null;
  artist: string | null;
  album: string | null;
  albumArtist: string | null;
  discNumber: number | null;
  trackNumber: number | null;
  genres: string[];
  year: number | null;
  bpm: number | null;
  key: string | null;
  language: string | null;
  mood: string | null;
  lengthInSeconds: number;
}

export interface CatalogTrack extends ScannedTrack {
  addedAt: string;
}

export type UnaddedFileReason = 'noLength' | 'unreadableTags';

export interface UnaddedFile {
  folderId: string;
  path: string;
  reason: UnaddedFileReason;
}

export type ScannedFile =
  { type: 'track'; track: ScannedTrack } | { type: 'unadded'; file: UnaddedFile };

export interface MusicLibrarySummary {
  folders: MusicFolder[];
  trackCount: number;
  unaddedFiles: UnaddedFile[];
}

export interface AddedDates {
  addedAtByPath: ReadonlyMap<string, string>;
  scannedAt: string;
}

export type TimeLeft = { type: 'unknown' } | { type: 'estimated'; seconds: number };

export interface FilesRead {
  readCount: number;
  fileCount: number;
}

const tagText = z.string().trim().min(1).nullable().catch(null);

const tagNumber = z.number().positive().nullable().catch(null);

const tagWholeNumber = tagNumber.transform(number => number && Math.round(number));

const genreName = z.string();

const genreNames = z.array(genreName);

const genreList = genreNames.catch([]);

const tagGenres = genreList.transform(genres =>
  genres.map(genre => genre.trim()).filter(genre => genre !== '')
);

export const catalogTagsSchema = z.object({
  title: tagText,
  artist: tagText,
  album: tagText,
  albumArtist: tagText,
  discNumber: tagWholeNumber,
  trackNumber: tagWholeNumber,
  genres: tagGenres,
  year: tagWholeNumber,
  bpm: tagWholeNumber,
  key: tagText,
  language: tagText,
  mood: tagText,
  lengthInSeconds: tagNumber,
});
