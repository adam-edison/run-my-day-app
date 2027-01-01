import { ClosableToast } from '../../layout/components/ClosableToast.component';
import { Sheet } from '../../layout/components/Sheet.component';
import type { AddTracksSheetProps } from '../playlist.domain';
import { TrackAdder } from './TrackAdder.component';

export function AddTracksSheet({ isOpen, notice, onAdd, onClose }: AddTracksSheetProps) {
  return (
    <Sheet title="Add tracks" isOpen={isOpen} isTall hasList onClose={onClose}>
      {isOpen && (
        <>
          <TrackAdder onAdd={onAdd} />
          <ClosableToast message={notice.message} onClose={notice.close} />
        </>
      )}
    </Sheet>
  );
}
