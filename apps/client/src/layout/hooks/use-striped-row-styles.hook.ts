import { themedStyles } from '../../theme/themed-styles.hook';
import { rowMinHeight } from '../../theme/theme.domain';

export const useStripedRowStyles = themedStyles(colors => ({
  item: {
    height: rowMinHeight,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  stripedItem: { backgroundColor: colors.stripe },
}));
