import { Link, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Menu } from '../../layout/components/Menu.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { useMenuAnchor } from '../../layout/hooks/use-menu-anchor.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import { useTrailNames } from '../hooks/use-trail-names.hook';
import type { BreadcrumbsProps, CrumbLinkProps } from '../navigation.domain';
import { toCrumbs, toShownCrumbs } from '../trail';
import { CrumbSeparator } from './CrumbSeparator.component';

export function Breadcrumbs({ root, trail }: BreadcrumbsProps) {
  const styles = useStyles();
  const menu = useMenuAnchor();
  const names = useTrailNames(trail);
  const crumbs = toCrumbs(root, trail, names);
  const { start, folded, end } = toShownCrumbs(crumbs);
  const foldedLabel = `Show ${folded.length} more ${folded.length === 1 ? 'routine' : 'routines'}`;

  return (
    <View role="navigation" aria-label="Breadcrumbs" style={styles.trail}>
      {start.map((crumb, index) => (
        <CrumbLink key={crumb.key} crumb={crumb} isRoot={index === 0} />
      ))}
      {folded.length > 0 && (
        <>
          <Pressable
            role="button"
            aria-label={foldedLabel}
            aria-haspopup="menu"
            aria-expanded={menu.isOpen}
            style={[styles.fold, menu.isOpen && styles.openFold]}
            onPress={menu.open}
          >
            <Text style={styles.crumbText}>…</Text>
          </Pressable>
          <CrumbSeparator />
        </>
      )}
      {end.map(crumb => (
        <CrumbLink key={crumb.key} crumb={crumb} isRoot={false} />
      ))}
      <Menu
        label="More routines in the path"
        isOpen={menu.isOpen}
        anchor={menu.anchor}
        footer={null}
        onClose={menu.close}
      >
        {folded.map(crumb => (
          <MenuItem
            key={crumb.key}
            label={crumb.name}
            onPress={() => {
              menu.close();
              router.dismissTo(crumb.href);
            }}
          />
        ))}
      </Menu>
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
  fold: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
    height: 44,
    borderRadius: radius.pill,
  },
  openFold: { backgroundColor: colors.accent },
  crumbText: {
    color: colors.accentForeground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.label,
  },
}));
