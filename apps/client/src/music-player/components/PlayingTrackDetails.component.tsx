import { toFileKey } from '@run-my-day/core/music-player';
import Pencil from 'lucide-react-native/icons/pencil';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { TrackDetailsDialog } from '../../music-library/components/TrackDetailsDialog.component';
import { useLibraryTracks } from '../../music-library/hooks/use-library-tracks.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { PlayingTrackDetailsProps } from '../music-player.domain';

export function PlayingTrackDetails({ file }: PlayingTrackDetailsProps) {
  const { mutedForeground } = useThemeColors();
  const { snapshot, trackDay } = useLibraryTracks();
  const [isOpen, setIsOpen] = useState(false);
  const { tracks } = snapshot.context;
  const track = tracks.find(({ folderId, path }) => isFile({ folderId, path }, file)) ?? null;

  return (
    <>
      <Pressable
        role="button"
        aria-haspopup="dialog"
        disabled={track === null}
        style={styles.row}
        onPress={() => setIsOpen(true)}
      >
        <Pencil size={17} color={mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
        <ThemedText>Track details</ThemedText>
      </Pressable>
      <TrackDetailsDialog
        track={isOpen ? track : null}
        day={trackDay}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}

function isFile(
  first: PlayingTrackDetailsProps['file'],
  second: PlayingTrackDetailsProps['file']
): boolean {
  return toFileKey(first) === toFileKey(second);
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 46,
    paddingHorizontal: cardPadding,
  },
});
