import { Pressable, View } from 'react-native';

import { ChosenMark } from '../../layout/components/ChosenMark.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { MusicChoiceRowProps } from '../music-setting.domain';

export function MusicChoiceRow({ choice, isDisabled, onPress }: MusicChoiceRowProps) {
  const styles = useStyles();
  const { name, detail, isChosen, isStriped } = choice;
  const label = detail === '' ? name : `${name}, ${detail}`;

  return (
    <View role="listitem" style={[styles.item, isStriped && styles.stripedItem]}>
      <Pressable
        role="button"
        aria-label={label}
        aria-pressed={isChosen}
        disabled={isDisabled}
        style={styles.row}
        onPress={onPress}
      >
        <ThemedText numberOfLines={1} style={styles.name}>
          {name}
        </ThemedText>
        <ThemedText variant="muted" numberOfLines={1} style={styles.detail}>
          {detail}
        </ThemedText>
        <ChosenMark isShown={isChosen} />
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  item: {
    height: rowMinHeight,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  stripedItem: { backgroundColor: colors.stripe },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 15 },
  name: { flex: 1, minWidth: 0, fontFamily: fontFamily.semibold },
  detail: { flexShrink: 1, maxWidth: '50%', fontSize: 13.5 },
}));
