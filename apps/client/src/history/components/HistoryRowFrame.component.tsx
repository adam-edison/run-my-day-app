import { Pressable, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { HistoryRowFrameProps } from '../history.domain';

export function HistoryRowFrame({
  label,
  change,
  isOpen,
  isStriped,
  style,
  onPress,
  children,
}: HistoryRowFrameProps) {
  const styles = useStyles();

  return (
    <View role="listitem">
      <Pressable
        role="button"
        aria-label={label}
        aria-expanded={isOpen}
        style={[styles.row, isStriped && styles.stripedRow, style]}
        onPress={onPress}
      >
        {children}
        <ThemedText variant="muted" numberOfLines={1} style={styles.change}>
          {change}
        </ThemedText>
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 15,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  stripedRow: { backgroundColor: colors.stripe },
  change: { flexShrink: 0, paddingLeft: 10, fontSize: 13.5, lineHeight: 18 },
}));
