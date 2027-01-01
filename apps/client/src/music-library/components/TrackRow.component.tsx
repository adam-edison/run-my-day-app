import { toFileKey } from '@run-my-day/core/music-player';
import { toTrackLengthText } from '@run-my-day/core/playlist';
import Pause from 'lucide-react-native/icons/pause';
import Play from 'lucide-react-native/icons/play';
import Plus from 'lucide-react-native/icons/plus';
import { Pressable } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { RowListItem } from '../../layout/components/RowListItem.component';
import { useRowHold } from '../../navigation/hooks/use-row-hold.hook';
import { holdableStyle } from '../../navigation/navigation.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { rowMinHeight } from '../../theme/theme.domain';
import type { TrackRowProps } from '../music-library.domain';
import { MissingFileIcon } from './MissingFileIcon.component';
import { TrackRowText } from './TrackRowText.component';

export function TrackRow({
  track,
  index,
  queryText,
  player,
  onOpen,
  onPickPlaylist,
}: TrackRowProps) {
  const styles = useStyles();
  const { shownTitle, lengthInSeconds, isMissing } = track;
  const holdProps = useRowHold(() => onOpen(track));
  const isCurrent = toFileKey(track) === player.currentKey;
  const isPlaying = isCurrent && player.isPlaying;

  return (
    <RowListItem
      index={index}
      isCurrent={isCurrent}
      style={[styles.row, isCurrent && styles.currentRow]}
    >
      <IconButton
        label={`Add ${shownTitle} to a playlist`}
        icon={Plus}
        isInBar
        onPress={() => onPickPlaylist(track)}
      />
      <Pressable role="button" {...holdProps} style={styles.track} onPress={() => onOpen(track)}>
        <TrackRowText track={track} queryText={queryText} isCurrent={isCurrent} />
        {isMissing && <MissingFileIcon />}
        <ThemedText variant="muted" style={styles.length}>
          {toTrackLengthText(lengthInSeconds)}
        </ThemedText>
      </Pressable>
      <IconButton
        label={`${isPlaying ? 'Pause' : 'Play'} ${shownTitle}${isMissing ? ', file missing' : ''}`}
        icon={isPlaying ? Pause : Play}
        isInBar
        disabled={player.isAppSpeaking}
        onPress={() => player.toggleTrack(track)}
      />
    </RowListItem>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: rowMinHeight,
    paddingHorizontal: 2,
  },
  currentRow: { backgroundColor: colors.now },
  track: {
    ...holdableStyle,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: 10,
    minWidth: 0,
  },
  length: { flexShrink: 0, fontSize: 13.5, fontVariant: ['tabular-nums'] },
}));
