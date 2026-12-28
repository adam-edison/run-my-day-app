import { PlaylistPickerSheet } from '../../playlist/components/PlaylistPickerSheet.component';
import { toAddedNotice } from '../../playlist/playlist.messages';
import type { TrackDialogsProps } from '../track-group.domain';
import { TrackDetailsDialog } from './TrackDetailsDialog.component';

export function TrackDialogs({ dialogs, day }: TrackDialogsProps) {
  const { openedTrack, pickedTrack, notice, openTrack, pickPlaylist } = dialogs;

  return (
    <>
      <TrackDetailsDialog track={openedTrack} day={day} onClose={() => openTrack(null)} />
      <PlaylistPickerSheet
        track={pickedTrack}
        onAdded={({ name }) => {
          const message = toAddedNotice(name);
          pickPlaylist(null);
          notice.show(message);
        }}
        onClose={() => pickPlaylist(null)}
      />
    </>
  );
}
