import { z } from 'zod';

export interface MusicFolder {
  id: string;
  name: string;
}

export interface ReadFileTags {
  title?: string;
  artist?: string;
  album?: string;
  genres?: string[];
  year?: number;
  bpm?: number;
  key?: string;
  language?: string;
  mood?: string;
  lengthInSeconds?: number;
}

export interface CatalogTrack {
  folderId: string;
  path: string;
  title: string | null;
  artist: string | null;
  album: string | null;
  genre: string | null;
  year: number | null;
  bpm: number | null;
  key: string | null;
  language: string | null;
  mood: string | null;
  lengthInSeconds: number | null;
}

export interface MusicLibrarySummary {
  folders: MusicFolder[];
  trackCount: number;
}

const tagText = z.string().trim().min(1).nullable().catch(null);

const tagNumber = z.number().positive().nullable().catch(null);

const tagWholeNumber = tagNumber.transform(number => number && Math.round(number));

const genreName = z.string();

const genreNames = z.array(genreName);

const genreList = genreNames.catch([]);

const tagGenre = genreList
  .transform(genres => genres.map(genre => genre.trim()).filter(genre => genre !== ''))
  .transform(genres => (genres.length > 0 ? genres.join(', ') : null));

export const catalogTagsSchema = z
  .object({
    title: tagText,
    artist: tagText,
    album: tagText,
    genres: tagGenre,
    year: tagWholeNumber,
    bpm: tagWholeNumber,
    key: tagText,
    language: tagText,
    mood: tagText,
    lengthInSeconds: tagNumber,
  })
  .transform(({ genres, ...tags }) => ({ ...tags, genre: genres }));
