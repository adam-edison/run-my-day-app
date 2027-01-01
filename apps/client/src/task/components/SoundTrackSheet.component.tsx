import { toPlaylistTrack } from '@run-my-day/core/playlist';

import { Sheet } from '../../layout/components/Sheet.component';
import { TrackAdder } from '../../playlist/components/TrackAdder.component';
import type { SoundTrackSheetProps } from '../step-sounds.domain';

export function SoundTrackSheet({ isOpen, onAdd, onClose }: SoundTrackSheetProps) {
  return (
    <Sheet title="A track from your Library" isOpen={isOpen} isTall hasList onClose={onClose}>
      {isOpen && (
        <TrackAdder onAdd={track => onAdd({ type: 'track', track: toPlaylistTrack(track) })} />
      )}
    </Sheet>
  );
}
