import { Link, usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { AreaLinkProps } from '../navigation.domain';

export function AreaLink({ area, isCurrent, layout }: AreaLinkProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { icon: Icon, name, pages } = area;
  const [firstPage] = pages;
  const pathname = usePathname();
  const isStacked = layout === 'stacked';
  const color = isCurrent ? colors.accentForeground : colors.foreground;

  const link = (
    <Pressable
      role="tab"
      aria-label={name}
      aria-selected={isCurrent}
      style={StyleSheet.flatten([
        isStacked ? styles.stackedLink : styles.inlineLink,
        isCurrent && styles.currentLink,
      ])}
    >
      <Icon size={isStacked ? 20 : 22} color={color} strokeWidth={iconStrokeWidth} aria-hidden />
      <Text style={[isStacked ? styles.stackedLabel : styles.inlineLabel, { color }]}>{name}</Text>
    </Pressable>
  );

  if (pathname === firstPage.path) {
    return link;
  }

  return (
    <Link href={firstPage.path} dismissTo asChild>
      {link}
    </Link>
  );
}

const useStyles = themedStyles(colors => ({
  inlineLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
  },
  stackedLink: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  currentLink: { backgroundColor: colors.accent },
  inlineLabel: { fontFamily: fontFamily.medium, fontSize: 17 },
  stackedLabel: { fontFamily: fontFamily.medium, fontSize: fontSize.caption },
}));
