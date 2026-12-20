import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { radius, spacing } from '../../theme/theme.domain';
import type { CardSectionProps } from '../layout.domain';

export function CardSection({ position, style, children }: CardSectionProps) {
  const styles = useStyles();
  return <View style={[styles.section, styles[position], style]}>{children}</View>;
}

const useStyles = themedStyles(colors => ({
  section: {
    paddingHorizontal: spacing.xxl,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  top: {
    gap: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    boxShadow: colors.cardShadow,
  },
  middle: {},
  bottom: {
    paddingBottom: spacing.xxl,
    borderBottomWidth: 1,
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
  },
}));
