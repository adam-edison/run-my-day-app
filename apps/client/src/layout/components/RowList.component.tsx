import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { cardPadding, type RowListProps } from '../layout.domain';

export function RowList({ label, children }: RowListProps) {
  const styles = useStyles();

  return (
    <View role="list" aria-label={label} style={styles.list}>
      {children}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  list: { marginHorizontal: -cardPadding, borderTopWidth: 1, borderColor: colors.border },
}));
