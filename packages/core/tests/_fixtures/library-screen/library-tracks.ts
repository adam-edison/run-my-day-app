import type {
  FoundTracksInput,
  TrackFilter,
} from '../../../src/library-screen/library-screen.domain';
import { toLibraryTracks } from '../../../src/library-screen/library-tracks.helpers';
import type { CatalogTrack } from '../../../src/music-library/music-library.domain';

export function toCatalogTrack(path: string, tags: Partial<CatalogTrack> = {}): CatalogTrack {
  return {
    folderId: 'music',
    path,
    title: null,
    artist: null,
    album: null,
    genre: null,
    year: null,
    bpm: null,
    key: null,
    language: null,
    mood: null,
    lengthInSeconds: 200,
    addedAt: '2026-12-01T08:00:00.000Z',
    ...tags,
  };
}

export function toFilter(...conditions: TrackFilter['conditions']): TrackFilter {
  return { type: 'group', match: 'all', conditions };
}

export function toFoundTracksInput(
  tracks: CatalogTrack[],
  view: Partial<Pick<FoundTracksInput, 'search' | 'filter' | 'sorts'>> = {}
): FoundTracksInput {
  return {
    tracks: toLibraryTracks(tracks),
    dayAndTimeHistory: [],
    search: '',
    filter: toFilter(),
    sorts: [{ property: 'title', direction: 'ascending' }],
    deviceTimeZone: 'America/New_York',
    now: '2026-12-22T17:00:00.000Z',
    ...view,
  };
}
