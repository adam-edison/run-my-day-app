import { Pressable, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { BlockChoiceRowProps } from '../block.domain';

export function BlockChoiceRow({ choice, onPress }: BlockChoiceRowProps) {
  const styles = useStyles();
  const { name, text } = choice;

  return (
    <View role="listitem">
      <Pressable role="button" aria-label={`${name}, ${text}`} style={styles.row} onPress={onPress}>
        <ThemedText numberOfLines={1} style={styles.name}>
          {name}
        </ThemedText>
        <ThemedText variant="muted" style={styles.text}>
          {text}
        </ThemedText>
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 46, paddingHorizontal: 15 },
  name: { flex: 1, minWidth: 0 },
  text: { flexShrink: 0, fontSize: 13.5 },
}));
