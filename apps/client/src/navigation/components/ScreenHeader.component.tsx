import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConnectionBadge } from '../../connection/components/ConnectionBadge.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { hiddenHeading } from '../../layout/layout.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import { useCurrentPlace } from '../hooks/use-current-place.hook';
import type { ScreenHeaderProps } from '../navigation.domain';
import { AccountMenu } from './AccountMenu.component';
import { AreaTabs } from './AreaTabs.component';
import { CaptureButton } from './CaptureButton.component';
import { HeaderSaveStatus } from './HeaderSaveStatus.component';
import { HomeTitle } from './HomeTitle.component';
import { ScreenTitles } from './ScreenTitles.component';

export function ScreenHeader({
  title,
  titleNote,
  breadcrumbs,
  saveStatus,
  actions,
  hasLine,
}: ScreenHeaderProps) {
  const styles = useStyles();
  const { top } = useSafeAreaInsets();
  const { area, page } = useCurrentPlace();
  const isPhone = useScreenSizeName() === 'phone';
  const barStyle = [styles.bar, { height: 48 + top, paddingTop: top }];

  if (area !== null && page !== null) {
    return (
      <View style={[barStyle, styles.areaBar]}>
        {page.path === '/' ? (
          <HomeTitle title={title} titleNote={titleNote} />
        ) : (
          <>
            <ThemedText role="heading" aria-level={1} style={styles.hiddenHeading}>
              {title}
            </ThemedText>
            <AreaTabs area={area} currentPage={page} />
          </>
        )}
        {!isPhone && <CaptureButton />}
        <ConnectionBadge />
        <AccountMenu />
      </View>
    );
  }

  return (
    <View style={[barStyle, styles.nestedBar, hasLine ? styles.line : styles.plainBar]}>
      {actions?.start}
      <View style={styles.titles}>
        <ScreenTitles title={title} titleNote={titleNote} breadcrumbs={breadcrumbs} />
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
  nestedBar: { paddingRight: 3 },
  plainBar: { paddingLeft: 5 },
  line: { borderBottomWidth: 1, borderColor: colors.border },
  titles: { flex: 1, minWidth: 0, justifyContent: 'center' },
  hiddenHeading,
}));
