import { Pressable, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { PlaylistChoiceRowProps } from '../playlist.domain';
import { toTrackCountText } from '../playlist.messages';

export function PlaylistChoiceRow({ playlist, isDisabled, onPress }: PlaylistChoiceRowProps) {
  const styles = useStyles();
  const { name, entries } = playlist;
  const text = toTrackCountText(entries);

  return (
    <View role="listitem">
      <Pressable
        role="button"
        aria-label={`${name}, ${text}`}
        disabled={isDisabled}
        style={styles.row}
        onPress={onPress}
      >
        <ThemedText numberOfLines={1} style={styles.name}>
          {name}
        </ThemedText>
        <ThemedText variant="muted" style={styles.count}>
          {text}
        </ThemedText>
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 46, paddingHorizontal: 15 },
  name: { flex: 1, minWidth: 0 },
  count: { flexShrink: 0, fontSize: 13.5 },
}));
