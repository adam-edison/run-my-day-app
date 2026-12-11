import { Link } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, rowMinHeight, spacing } from '../../theme/theme.domain';
import type { LinkRowProps } from '../layout.domain';

export function LinkRow({ href, title, children }: PropsWithChildren<LinkRowProps>) {
  const styles = useStyles();

  return (
    <View role="listitem" style={styles.row}>
      <Link href={href} role="link" style={styles.title}>
        {title}
      </Link>
      {children}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingRight: spacing.lg,
    minHeight: rowMinHeight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  title: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: 6,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
  },
}));
