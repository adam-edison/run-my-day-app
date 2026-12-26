import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, spacing } from '../../theme/theme.domain';
import type { HistoryFieldValueProps } from '../history.domain';

export function HistoryFieldValue({ value }: HistoryFieldValueProps) {
  const styles = useStyles();

  if (value.type === 'text') {
    return <ThemedText style={styles.text}>{value.text}</ThemedText>;
  }

  return (
    <View role="list" style={styles.list}>
      {value.items.map((item, index) => (
        <ThemedText key={`${index} ${item}`} role="listitem" style={styles.text}>
          {`${index + 1}. ${item}`}
        </ThemedText>
      ))}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  text: {
    flex: 1,
    flexShrink: 1,
    color: colors.foreground,
    fontSize: fontSize.body,
    lineHeight: 20,
  },
  list: { flex: 1, gap: spacing.xxs },
}));
