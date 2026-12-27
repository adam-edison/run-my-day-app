import { Sheet } from '../../layout/components/Sheet.component';
import type { PlaylistPickerSheetProps } from '../playlist.domain';
import { PlaylistPicker } from './PlaylistPicker.component';

export function PlaylistPickerSheet({ track, onAdded, onClose }: PlaylistPickerSheetProps) {
  return (
    <Sheet title="Add to a playlist" isOpen={track !== null} onClose={onClose}>
      {track !== null && <PlaylistPicker track={track} onAdded={onAdded} />}
    </Sheet>
  );
}
