import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { cardPadding, type OptionLineProps } from '../layout.domain';

export function OptionLine({ isTall = false, children }: OptionLineProps) {
  const styles = useStyles();
  return <View style={[styles.line, isTall && styles.tallLine]}>{children}</View>;
}

const useStyles = themedStyles(colors => ({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minHeight: 40,
    paddingLeft: cardPadding,
    paddingRight: 12,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  tallLine: { minHeight: 52 },
}));
