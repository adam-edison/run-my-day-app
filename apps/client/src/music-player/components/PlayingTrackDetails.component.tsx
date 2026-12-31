import { toFileKey } from '@run-my-day/core/music-player';
import { useEffect } from 'react';

import { TrackDetailsDialog } from '../../music-library/components/TrackDetailsDialog.component';
import { useLibraryTracks } from '../../music-library/hooks/use-library-tracks.hook';
import type { PlayingTrackDetailsProps } from '../music-player.domain';

export function PlayingTrackDetails({ file, onClose }: PlayingTrackDetailsProps) {
  const { snapshot, trackDay } = useLibraryTracks();
  const { tracks } = snapshot.context;
  const fileKey = toFileKey(file);
  const track = tracks.find(candidate => toFileKey(candidate) === fileKey) ?? null;
  const isMissing = track === null && !snapshot.matches('loading');

  useEffect(() => {
    if (isMissing) {
      onClose();
    }
  }, [isMissing, onClose]);

  return <TrackDetailsDialog track={track} day={trackDay} onClose={onClose} />;
}
