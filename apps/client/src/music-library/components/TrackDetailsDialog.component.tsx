import { toTrackText } from '@run-my-day/core/library-screen';
import { toFileKey } from '@run-my-day/core/music-player';

import { Dialog } from '../../layout/components/Dialog.component';
import { trackDetailLines } from '../library.messages';
import type { TrackDetailsDialogProps } from '../music-library.domain';
import { TrackDetailLine } from './TrackDetailLine.component';
import { TrackPlaysLine } from './TrackPlaysLine.component';

export function TrackDetailsDialog({ track, day, onClose }: TrackDetailsDialogProps) {
  return (
    <Dialog title="Track details" isOpen={track !== null} footer={null} onClose={onClose}>
      {track !== null && (
        <>
          {trackDetailLines.map(line => {
            const values = line.map(({ property, label }) => ({
              label,
              text: toTrackText(track, property, day),
            }));
            return (
              <TrackDetailLine key={values.map(({ label }) => label).join()} values={values} />
            );
          })}
          <TrackPlaysLine key={toFileKey(track)} track={track} day={day} />
        </>
      )}
    </Dialog>
  );
}
