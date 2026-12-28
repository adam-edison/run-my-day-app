import { Link } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Pressable, StyleSheet, View } from 'react-native';

import { RowListItem } from '../../layout/components/RowListItem.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth } from '../../theme/theme.domain';
import { toTrackCountText } from '../music-library.messages';
import { trackGroupRowHeight, type TrackGroupRowProps } from '../track-group.domain';
import { toGroupHref } from '../track-group-address';
import { toGroupDetailText, toGroupTitle } from '../track-group.messages';

export function TrackGroupRow({ kind, group, index }: TrackGroupRowProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const title = toGroupTitle(kind, group.name);
  const detail = toGroupDetailText(kind, group);
  const count = toTrackCountText(group.tracks.length);
  const label = [title, detail, count].filter(text => text !== '').join(', ');

  return (
    <RowListItem index={index} style={styles.row}>
      <Link href={toGroupHref(kind, group)} asChild>
        <Pressable aria-label={label} style={StyleSheet.flatten(styles.link)}>
          <View style={styles.texts}>
            <ThemedText
              variant={group.name === null ? 'muted' : 'body'}
              numberOfLines={1}
              style={styles.name}
            >
              {title}
            </ThemedText>
            {detail !== '' && (
              <ThemedText variant="muted" numberOfLines={1} style={styles.detail}>
                {detail}
              </ThemedText>
            )}
          </View>
          <ThemedText variant="muted" style={styles.count}>
            {count}
          </ThemedText>
          <ChevronRight
            size={16}
            color={colors.mutedForeground}
            strokeWidth={iconStrokeWidth}
            aria-hidden
          />
        </Pressable>
      </Link>
    </RowListItem>
  );
}

const useStyles = themedStyles(() => ({
  row: { height: trackGroupRowHeight, minHeight: trackGroupRowHeight, paddingHorizontal: 0 },
  link: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: cardPadding,
  },
  texts: { flex: 1, minWidth: 0 },
  name: { fontFamily: fontFamily.semibold, lineHeight: 20 },
  detail: { fontSize: 13.5, lineHeight: 18 },
  count: { flexShrink: 0, fontSize: 13.5 },
}));
