import { View } from 'react-native';

import { ConnectionBadge } from '../../connection/components/ConnectionBadge.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import { useCurrentPlace } from '../hooks/use-current-place.hook';
import type { ActionRowProps, ScreenHeaderProps } from '../navigation.domain';
import { AccountMenu } from './AccountMenu.component';
import { AreaTabs } from './AreaTabs.component';
import { CaptureButton } from './CaptureButton.component';

export function ScreenHeader({
  title,
  isTitleHidden,
  breadcrumbs,
  count,
  actions,
}: ScreenHeaderProps) {
  const styles = useStyles();
  const { area, page } = useCurrentPlace();
  const isPhone = useScreenSizeName() === 'phone';

  if (breadcrumbs) {
    return (
      <View style={styles.nestedHeader}>
        <ActionRow actions={actions}>
          <View style={styles.grow} />
        </ActionRow>
        {breadcrumbs}
        <ThemedText
          role="heading"
          variant="pageTitle"
          style={isTitleHidden && styles.hiddenHeading}
        >
          {title}
        </ThemedText>
      </View>
    );
  }

  if (area === null || page === null) {
    return (
      <ActionRow actions={actions}>
        <ThemedText role="heading" variant="pageTitle" style={styles.grow}>
          {title}
        </ThemedText>
      </ActionRow>
    );
  }

  const tabs = <AreaTabs area={area} currentPage={page} count={count} isStretched={isPhone} />;

  return (
    <View style={styles.areaHeader}>
      <View style={styles.row}>
        <ThemedText
          role="heading"
          style={isPhone ? [styles.grow, styles.areaName] : styles.hiddenHeading}
        >
          {area.name}
        </ThemedText>
        {!isPhone && <View style={styles.grow}>{tabs}</View>}
        {!isPhone && <CaptureButton />}
        <ConnectionBadge />
        <AccountMenu />
      </View>
      {isPhone && tabs}
    </View>
  );
}

function ActionRow({ actions, children }: ActionRowProps) {
  const styles = useStyles();
  const isPhone = useScreenSizeName() === 'phone';

  return (
    <View style={styles.row}>
      {actions?.start}
      {children}
      {actions?.end}
      {!isPhone && <CaptureButton />}
      <ConnectionBadge />
      <AccountMenu />
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  areaHeader: { gap: spacing.md },
  nestedHeader: { gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  grow: { flex: 1 },
  areaName: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
  },
  hiddenHeading: {
    position: 'absolute',
    width: 1,
    height: 1,
    overflow: 'hidden',
    opacity: 0,
  },
}));
