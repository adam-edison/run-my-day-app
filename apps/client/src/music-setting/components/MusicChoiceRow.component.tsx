import { Pressable, StyleSheet } from 'react-native';

import { ChosenMark } from '../../layout/components/ChosenMark.component';
import { RowListItem } from '../../layout/components/RowListItem.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { MusicChoiceRowProps } from '../music-setting.domain';

export function MusicChoiceRow({ choice, isDisabled, onPress }: MusicChoiceRowProps) {
  const { name, detail, isChosen, isStriped } = choice;
  const label = detail === '' ? name : `${name}, ${detail}`;

  return (
    <RowListItem index={isStriped ? 1 : 0} style={styles.item}>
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
    </RowListItem>
  );
}

const styles = StyleSheet.create({
  item: { height: rowMinHeight, paddingHorizontal: 0 },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 15 },
  name: { flex: 1, minWidth: 0, fontFamily: fontFamily.semibold },
  detail: { flexShrink: 1, maxWidth: '50%', fontSize: 13.5 },
});
