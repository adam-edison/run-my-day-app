import type { PropsWithChildren } from 'react';
import { View, type ViewProps } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import { cardPadding } from '../layout.domain';

export function Card({ style, children, ...viewProps }: PropsWithChildren<ViewProps>) {
  const styles = useStyles();

  return (
    <View {...viewProps} style={[styles.card, style]}>
      {children}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  card: {
    gap: spacing.md,
    padding: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
}));
