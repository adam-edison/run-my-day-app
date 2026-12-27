import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ListMusic from 'lucide-react-native/icons/list-music';
import { View } from 'react-native';

import { RowListItem } from '../../layout/components/RowListItem.component';
import { RowLink } from '../../navigation/components/RowLink.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth, radius, rowMinHeight } from '../../theme/theme.domain';
import type { ArchivedPlaylistRowProps } from '../playlist.domain';
import { toTracksText } from '../playlist.messages';

export function ArchivedPlaylistRow({ playlist, index }: ArchivedPlaylistRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { id, name, entries } = playlist;
  const text = toTracksText(entries);

  return (
    <RowListItem index={index} style={styles.row}>
      <RowLink
        pathname="/playlists/[id]"
        id={id}
        label={`${name}, ${text}`}
        isDisabled={false}
        style={styles.link}
      >
        <View style={styles.tile}>
          <ListMusic size={15} color={colors.focus} strokeWidth={iconStrokeWidth} aria-hidden />
        </View>
        <View style={styles.texts}>
          <ThemedText numberOfLines={1} style={styles.name}>
            {name}
          </ThemedText>
          <ThemedText variant="muted" numberOfLines={1} style={styles.text}>
            {text}
          </ThemedText>
        </View>
        <ChevronRight
          size={16}
          color={colors.mutedForeground}
          strokeWidth={iconStrokeWidth}
          aria-hidden
        />
      </RowLink>
    </RowListItem>
  );
}

const useStyles = themedStyles(colors => ({
  row: { height: rowMinHeight, paddingHorizontal: 0 },
  link: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 15,
  },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 28,
    height: 28,
    borderRadius: radius.base,
    backgroundColor: colors.repeatDay,
  },
  texts: { flex: 1, minWidth: 0 },
  name: { fontFamily: fontFamily.semibold, lineHeight: 20 },
  text: { fontSize: 13.5, lineHeight: 18 },
}));
