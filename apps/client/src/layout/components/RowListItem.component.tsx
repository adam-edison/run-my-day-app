import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { rowMinHeight } from '../../theme/theme.domain';
import { cardPadding, type RowListItemProps } from '../layout.domain';

export function RowListItem({ index, isCurrent, style, children }: RowListItemProps) {
  const styles = useStyles();
  const isStriped = index % 2 === 1;

  return (
    <View
      role="listitem"
      aria-current={isCurrent}
      style={[styles.row, isStriped && styles.stripedRow, style]}
    >
      {children}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    minHeight: rowMinHeight,
    paddingHorizontal: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  stripedRow: { backgroundColor: colors.stripe },
}));
