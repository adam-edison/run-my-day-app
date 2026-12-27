import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';

export function PageLine({ children }: PropsWithChildren) {
  const styles = useStyles();
  return <View style={styles.line}>{children}</View>;
}

const useStyles = themedStyles(colors => ({
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    paddingLeft: 15,
    paddingRight: 3,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
}));
