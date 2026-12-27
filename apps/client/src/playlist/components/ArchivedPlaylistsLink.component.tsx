import { Link } from 'expo-router';
import Archive from 'lucide-react-native/icons/archive';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, rowMinHeight } from '../../theme/theme.domain';
import type { ArchivedPlaylistsLinkProps } from '../playlist.domain';

export function ArchivedPlaylistsLink({ count, isStriped }: ArchivedPlaylistsLinkProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const iconProps = {
    color: colors.mutedForeground,
    strokeWidth: iconStrokeWidth,
    'aria-hidden': true,
  };

  return (
    <Link href="/playlists/archived" asChild>
      <Pressable
        aria-label={`Archived playlists, ${count}`}
        style={StyleSheet.flatten([styles.row, isStriped && styles.stripedRow])}
      >
        <Archive size={17} {...iconProps} />
        <ThemedText variant="muted" style={styles.name}>
          Archived playlists
        </ThemedText>
        <ThemedText variant="muted" style={styles.count}>
          {count}
        </ThemedText>
        <ChevronRight size={16} {...iconProps} />
      </Pressable>
    </Link>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: rowMinHeight,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  stripedRow: { backgroundColor: colors.stripe },
  name: { flex: 1, minWidth: 0 },
  count: { fontSize: 13.5 },
}));
