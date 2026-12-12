import { Link } from 'expo-router';
import { Fragment } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { AreaTabsProps } from '../navigation.domain';

export function AreaTabs({ area, currentPage, count, isStretched }: AreaTabsProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View
      role="tablist"
      aria-label={`${area.name} pages`}
      style={[styles.tabs, isStretched && styles.stretchedTabs]}
    >
      {area.pages.map(({ name, path, icon: Icon }) => {
        const isCurrent = path === currentPage.path;
        const color = isCurrent ? colors.accentForeground : colors.mutedForeground;
        const isCountShown = isCurrent && count !== null;

        const tab = (
          <Pressable
            role="tab"
            aria-selected={isCurrent}
            style={StyleSheet.flatten([
              styles.tab,
              isStretched && styles.stretchedTab,
              isCurrent && styles.currentTab,
            ])}
          >
            <Icon size={16} color={color} strokeWidth={iconStrokeWidth} aria-hidden />
            <Text style={[styles.label, { color }]}>{name}</Text>
            {isCountShown && <Text style={[styles.count, { color }]}>{count}</Text>}
          </Pressable>
        );

        if (isCurrent) {
          return <Fragment key={name}>{tab}</Fragment>;
        }

        return (
          <Link key={name} href={path} replace asChild>
            {tab}
          </Link>
        );
      })}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  tabs: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    padding: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  stretchedTabs: { alignSelf: 'stretch' },
  stretchedTab: { flex: 1, justifyContent: 'center' },
  currentTab: { backgroundColor: colors.accent },
  label: { fontFamily: fontFamily.medium, fontSize: fontSize.body },
  count: { fontFamily: fontFamily.regular, fontSize: fontSize.caption },
}));
