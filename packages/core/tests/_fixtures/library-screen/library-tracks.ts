import type {
  FoundTracksInput,
  TrackFilter,
  TrackProperty,
} from '../../../src/library-screen/library-screen.domain';
import { toLibraryTracks } from '../../../src/library-screen/library-tracks.helpers';
import type { ListNumberRange } from '../../../src/list-query/list-query.domain';
import type { CatalogTrack } from '../../../src/music-library/music-library.domain';
import { toScannedTrack } from '../music-library/scanned-track';

export function toCatalogTrack(path: string, tags: Partial<CatalogTrack> = {}): CatalogTrack {
  return {
    ...toScannedTrack('music', path),
    addedAt: '2026-12-01T08:00:00.000Z',
    isMissing: false,
    ...tags,
  };
}

export function toFilter(...conditions: TrackFilter['conditions']): TrackFilter {
  return { type: 'group', match: 'all', conditions };
}

export function toRangeCondition(property: TrackProperty, value: ListNumberRange) {
  return { type: 'condition' as const, property, operator: 'isBetween' as const, value };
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
