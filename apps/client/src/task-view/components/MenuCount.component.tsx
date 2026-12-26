import { Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, radius } from '../../theme/theme.domain';
import type { MenuCountProps } from '../task-view.domain';

export function MenuCount({ count }: MenuCountProps) {
  const styles = useStyles();
  return count === 0 ? null : <Text style={styles.count}>{count}</Text>;
}

const useStyles = themedStyles(colors => ({
  count: {
    paddingHorizontal: 8,
    paddingVertical: 1,
    overflow: 'hidden',
    borderRadius: radius.base,
    backgroundColor: colors.stripe,
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: 12.5,
  },
}));
