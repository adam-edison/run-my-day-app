import { Text } from 'react-native';

import { themedStyles } from '../themed-styles.hook';
import { fontFamily, fontSize } from '../theme.domain';
import type { ThemedTextProps } from '../theme.domain';

export function ThemedText({ variant = 'body', style, ...textProps }: ThemedTextProps) {
  const styles = useStyles();
  return <Text {...textProps} style={[styles[variant], style]} />;
}

const useStyles = themedStyles((colors, sizes) => ({
  body: { color: colors.foreground, fontFamily: fontFamily.regular, fontSize: fontSize.body },
  muted: { color: colors.mutedForeground, fontFamily: fontFamily.regular, fontSize: fontSize.body },
  label: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.label },
  sectionTitle: {
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.cardTitle,
    lineHeight: 23,
  },
  pageTitle: {
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: sizes.pageTitle,
    letterSpacing: -0.5,
  },
  error: { color: colors.destructive, fontFamily: fontFamily.regular, fontSize: fontSize.body },
}));
