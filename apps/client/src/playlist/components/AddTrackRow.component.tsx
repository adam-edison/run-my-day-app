import { toPlaylistTrack, toPlaylistTrackTitle } from '@run-my-day/core/playlist';
import Plus from 'lucide-react-native/icons/plus';

import { IconButton } from '../../form/components/IconButton.component';
import { RowListItem } from '../../layout/components/RowListItem.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { type AddTrackRowProps, playlistTrackHeight } from '../playlist.domain';
import { TrackText } from './TrackText.component';

export function AddTrackRow({ track, index, onAdd }: AddTrackRowProps) {
  const styles = useStyles();
  const shownTrack = toPlaylistTrack(track);

  return (
    <RowListItem index={index} style={styles.row}>
      <TrackText track={shownTrack} isMissing={track.isMissing} />
      <IconButton
        label={`Add ${toPlaylistTrackTitle(shownTrack)}`}
        icon={Plus}
        isInBar
        onPress={() => onAdd(track)}
      />
    </RowListItem>
  );
}

const useStyles = themedStyles(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: playlistTrackHeight,
    height: playlistTrackHeight,
    paddingRight: 2,
  },
}));
