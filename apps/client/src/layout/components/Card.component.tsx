import type { PropsWithChildren } from 'react';
import { View, type ViewProps } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';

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
    gap: spacing.xl,
    padding: spacing.xxl,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    backgroundColor: colors.card,
    boxShadow: colors.cardShadow,
  },
}));
