import { View } from 'react-native';

import { AccountMenu } from '../../navigation/components/AccountMenu.component';
import { AreaTabs } from '../../navigation/components/AreaTabs.component';
import { useCurrentArea } from '../../navigation/hooks/use-current-area.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import type { ScreenHeaderProps } from '../layout.domain';

export function ScreenHeader({ title, isAreaPage, count, actions }: ScreenHeaderProps) {
  const styles = useStyles();
  const area = useCurrentArea();
  const isPhone = useScreenSizeName() === 'phone';

  if (!isAreaPage || area === null) {
    return (
      <View style={styles.row}>
        {actions?.start}
        <ThemedText role="heading" variant="pageTitle" style={styles.grow}>
          {title}
        </ThemedText>
        {actions?.end}
        <AccountMenu />
      </View>
    );
  }

  const tabs = <AreaTabs area={area} currentPage={title} count={count} />;

  return (
    <View style={styles.areaHeader}>
      <View style={styles.row}>
        {isPhone ? (
          <ThemedText role="heading" style={[styles.grow, styles.areaName]}>
            {area.name}
          </ThemedText>
        ) : (
          <View style={styles.grow}>{tabs}</View>
        )}
        <AccountMenu />
      </View>
      {isPhone && tabs}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  areaHeader: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  grow: { flex: 1 },
  areaName: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
  },
}));
