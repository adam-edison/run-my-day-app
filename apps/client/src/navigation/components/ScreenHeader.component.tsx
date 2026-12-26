import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConnectionBadge } from '../../connection/components/ConnectionBadge.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { useCurrentPlace } from '../hooks/use-current-place.hook';
import type { ScreenHeaderProps } from '../navigation.domain';
import { AccountMenu } from './AccountMenu.component';
import { AreaTabs } from './AreaTabs.component';
import { CaptureButton } from './CaptureButton.component';
import { HeaderSaveStatus } from './HeaderSaveStatus.component';

export function ScreenHeader({ title, breadcrumbs, saveStatus, actions }: ScreenHeaderProps) {
  const styles = useStyles();
  const { top } = useSafeAreaInsets();
  const { area, page } = useCurrentPlace();
  const isPhone = useScreenSizeName() === 'phone';
  const barStyle = [styles.bar, { height: 48 + top, paddingTop: top }];

  if (area !== null && page !== null) {
    return (
      <View style={[barStyle, styles.areaBar]}>
        <ThemedText role="heading" aria-level={1} style={styles.hiddenHeading}>
          {title}
        </ThemedText>
        <AreaTabs area={area} currentPage={page} />
        {!isPhone && <CaptureButton />}
        <ConnectionBadge />
        <AccountMenu />
      </View>
    );
  }

  return (
    <View style={[barStyle, styles.nestedBar]}>
      {actions?.start}
      <View style={styles.titles}>
        {breadcrumbs}
        <ThemedText
          role="heading"
          aria-level={1}
          variant="sectionTitle"
          numberOfLines={1}
          style={breadcrumbs !== undefined && styles.hiddenHeading}
        >
          {title}
        </ThemedText>
        {saveStatus !== null && <HeaderSaveStatus status={saveStatus} />}
      </View>
      <ConnectionBadge />
      {actions?.end}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  bar: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.background },
  areaBar: { gap: 6, paddingLeft: 5, paddingRight: 9 },
  nestedBar: { paddingRight: 3, borderBottomWidth: 1, borderColor: colors.border },
  titles: { flex: 1, minWidth: 0, justifyContent: 'center' },
  hiddenHeading: {
    position: 'absolute',
    width: 1,
    height: 1,
    overflow: 'hidden',
    opacity: 0,
  },
}));
