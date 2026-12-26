import { Link } from 'expo-router';
import { Fragment } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius } from '../../theme/theme.domain';
import type { AreaTabsProps } from '../navigation.domain';

export function AreaTabs({ area, currentPage }: AreaTabsProps) {
  const styles = useStyles();

  return (
    <View role="tablist" aria-label={`${area.name} pages`} style={styles.tabs}>
      {area.pages.map(({ name, path }) => {
        const isCurrent = path === currentPage.path;

        const tab = (
          <Pressable role="tab" aria-selected={isCurrent} style={StyleSheet.flatten(styles.tab)}>
            <Text style={[styles.label, isCurrent && styles.currentLabel]}>{name}</Text>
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
  tabs: { flex: 1, minWidth: 0, flexDirection: 'row', gap: 1 },
  tab: {
    justifyContent: 'center',
    height: 36,
    paddingHorizontal: 8.5,
    borderRadius: radius.base,
  },
  label: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
  },
  currentLabel: { color: colors.foreground, fontFamily: fontFamily.bold },
}));
