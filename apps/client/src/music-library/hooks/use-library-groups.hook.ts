import {
  type LibraryScreenContext,
  toFoundGroups,
  toTrackGroups,
} from '@run-my-day/core/library-screen';
import { useMemo } from 'react';

export function useLibraryGroups({
  tracks,
  list,
  search,
}: Pick<LibraryScreenContext, 'tracks' | 'list' | 'search'>) {
  const groups = useMemo(
    () => (list === 'track' ? [] : toTrackGroups(tracks, list)),
    [tracks, list]
  );
  const foundGroups = useMemo(() => toFoundGroups(groups, search), [groups, search]);

  return { groupCount: groups.length, foundGroups };
}
