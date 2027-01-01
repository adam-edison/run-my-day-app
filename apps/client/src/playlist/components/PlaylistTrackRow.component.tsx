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
  player,
  onMoveEntry,
  onToggleSelected,
}: PlaylistTrackRowProps) {
  const styles = useStyles();
  const { key, track, isMissing } = entry;
  const title = toPlaylistTrackTitle(track);
  const isCurrent = key === player.currentKey;
  const isSkipped = isMissing && !player.isPlaying;
  const onToggle = onToggleSelected === null ? null : () => onToggleSelected(key);
  const action = isCurrent && player.isPlaying ? 'Pause' : 'Play';
  const playProps = {
    role: 'button',
    'aria-label': `${action} ${title}${isMissing ? ', file missing' : ''}`,
    disabled: player.isAppSpeaking,
    onPress: () => (isSkipped ? player.playFrom(key) : player.togglePlace(key)),
  } as const;

  return (
    <SortableEntryRow
      name={title}
      index={index}
      height={playlistTrackHeight}
      canEdit={canEdit}
      isHandleShown={!isArchived}
      isSelected={isSelected}
      isCurrent={isCurrent}
      onMove={toIndex => onMoveEntry(key, toIndex)}
      onToggle={onToggle}
    >
      <Pressable
        style={styles.contents}
        {...(onToggle === null ? playProps : { tabIndex: -1, onPress: onToggle })}
      >
        <TrackText track={track} isCurrent={isCurrent} isMissing={isMissing} />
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
