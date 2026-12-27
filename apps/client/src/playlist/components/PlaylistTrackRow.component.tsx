import { toPlaylistTrackTitle } from '@run-my-day/core/playlist';
import { Pressable } from 'react-native';

import { SortableEntryRow } from '../../form/components/SortableEntryRow.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { playlistTrackHeight, type PlaylistTrackRowProps } from '../playlist.domain';
import { TrackText } from './TrackText.component';

export function PlaylistTrackRow({
  entry,
  index,
  canEdit,
  isArchived,
  isSelected,
  onMoveEntry,
  onToggleSelected,
}: PlaylistTrackRowProps) {
  const styles = useStyles();
  const { key, track } = entry;
  const onToggle = onToggleSelected === null ? null : () => onToggleSelected(key);

  return (
    <SortableEntryRow
      name={toPlaylistTrackTitle(track)}
      index={index}
      height={playlistTrackHeight}
      canEdit={canEdit}
      isHandleShown={!isArchived}
      isSelected={isSelected}
      onMove={toIndex => onMoveEntry(key, toIndex)}
      onToggle={onToggle}
    >
      <Pressable
        tabIndex={-1}
        disabled={onToggle === null}
        style={styles.contents}
        onPress={() => onToggle?.()}
      >
        <TrackText track={track} />
      </Pressable>
    </SortableEntryRow>
  );
}

const useStyles = themedStyles(() => ({
  contents: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 3,
    paddingRight: 15,
  },
}));
