import { Link } from 'expo-router';
import { Fragment } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, radius } from '../../theme/theme.domain';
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
        <Fragment key={crumb.key}>
          {index > 0 && <CrumbSeparator />}
          <CrumbLink crumb={crumb} isRoot={index === 0} />
        </Fragment>
      ))}
    </View>
  );
}

function CrumbLink({ crumb, isRoot }: CrumbLinkProps) {
  const styles = useStyles();

  return (
    <Link href={crumb.href} dismissTo asChild>
      <Pressable
        hitSlop={{ top: 14, bottom: 11 }}
        style={StyleSheet.flatten([styles.crumb, isRoot && styles.rootCrumb])}
      >
        <Text numberOfLines={1} style={styles.crumbText}>
          {crumb.name}
        </Text>
      </Pressable>
    </Link>
  );
}

const useStyles = themedStyles(colors => ({
  trail: { flexDirection: 'row', alignItems: 'center', gap: 2, height: 19 },
  crumb: {
    flexShrink: 1,
    justifyContent: 'center',
    height: 19,
    borderRadius: radius.base,
  },
  rootCrumb: { flexShrink: 0 },
  crumbText: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.medium,
    fontSize: 13.5,
    lineHeight: 19,
  },
}));
