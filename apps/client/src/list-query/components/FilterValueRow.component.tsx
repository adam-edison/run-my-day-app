import { Pressable, View } from 'react-native';

import { TickBox } from '../../form/components/TickBox.component';
import { useSpaceToggle } from '../../form/hooks/use-space-toggle.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, rowMinHeight, spacing } from '../../theme/theme.domain';
import type { FilterValueRowProps } from '../list-query.domain';

export function FilterValueRow({ value, isChosen, onToggle }: FilterValueRowProps) {
  const styles = useStyles();
  const toggleRef = useSpaceToggle(onToggle);

  return (
    <View role="listitem">
      <Pressable
        ref={toggleRef}
        role="checkbox"
        aria-label={value}
        aria-checked={isChosen}
        style={styles.row}
        onPress={onToggle}
      >
        <ThemedText numberOfLines={1} style={styles.value}>
          {value}
        </ThemedText>
        <TickBox isChecked={isChosen} />
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    height: rowMinHeight,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  value: {
    flex: 1,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
  },
}));
