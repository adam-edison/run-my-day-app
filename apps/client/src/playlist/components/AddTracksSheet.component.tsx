import { Sheet } from '../../layout/components/Sheet.component';
import type { AddTracksSheetProps } from '../playlist.domain';
import { TrackAdder } from './TrackAdder.component';

export function AddTracksSheet({ isOpen, notice, onAdd, onClose }: AddTracksSheetProps) {
  return (
    <Sheet title="Add tracks" isOpen={isOpen} isTall hasList onClose={onClose}>
      {isOpen && <TrackAdder notice={notice} onAdd={onAdd} />}
    </Sheet>
  );
}
