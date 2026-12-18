import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import { useTrailNames } from '../hooks/use-trail-names.hook';
import type { BreadcrumbsProps, CrumbLinkProps } from '../navigation.domain';
import { toCrumbs } from '../trail';
import { CrumbSeparator } from './CrumbSeparator.component';

export function Breadcrumbs({ root, trail }: BreadcrumbsProps) {
  const styles = useStyles();
  const names = useTrailNames(trail);
  const crumbs = toCrumbs(root, trail, names);

  return (
    <View role="navigation" aria-label="Breadcrumbs" style={styles.trail}>
      {crumbs.map((crumb, index) => (
        <CrumbLink key={crumb.key} crumb={crumb} isRoot={index === 0} />
      ))}
    </View>
  );
}

function CrumbLink({ crumb, isRoot }: CrumbLinkProps) {
  const styles = useStyles();

  return (
    <>
      <Link href={crumb.href} dismissTo asChild>
        <Pressable style={StyleSheet.flatten([styles.crumb, isRoot && styles.rootCrumb])}>
          <Text numberOfLines={1} style={styles.crumbText}>
            {crumb.name}
          </Text>
        </Pressable>
      </Link>
      <CrumbSeparator />
    </>
  );
}

const useStyles = themedStyles(colors => ({
  trail: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs, minHeight: 44 },
  crumb: {
    flexShrink: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.pill,
  },
  rootCrumb: { flexShrink: 0 },
  crumbText: {
    color: colors.accentForeground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
  },
}));
