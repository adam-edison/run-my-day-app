import {
  toNamedGroups,
  toTrackGroupItems,
  toTrackGroups,
  type TrackGroupKind,
} from '@run-my-day/core/library-screen';
import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import type { TrackGroupParams } from '../track-group.domain';
import { toGroupTitle } from '../track-group.messages';
import { useLibraryTracks } from './use-library-tracks.hook';

export function useTrackGroup(kind: TrackGroupKind) {
  const { name = null, albumArtist = null } = useLocalSearchParams<TrackGroupParams>();
  const { snapshot, refresh, trackDay } = useLibraryTracks();
  const { tracks } = snapshot.context;
  const { group, items } = useMemo(() => {
    const groups = toTrackGroups(tracks, kind);
    const [namedGroup = null] = toNamedGroups(groups, { name, albumArtist });
    const groupItems = namedGroup === null ? [] : toTrackGroupItems(tracks, kind, namedGroup);
    return { group: namedGroup, items: groupItems };
  }, [tracks, kind, name, albumArtist]);

  return {
    phase: snapshot.value,
    title: toGroupTitle(kind, group === null ? name : group.name),
    group,
    items,
    trackDay,
    retry: refresh,
  };
}
