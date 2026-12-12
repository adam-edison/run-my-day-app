import { View } from 'react-native';

import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { useBottomBarVisibility } from '../hooks/use-bottom-bar-visibility.hook';
import { useCurrentPlace } from '../hooks/use-current-place.hook';
import type { AppNavigationProps } from '../navigation.domain';
import { PageScrollContext } from '../page-scroll.context';
import { BottomBar } from './BottomBar.component';
import { Sidebar } from './Sidebar.component';

export function AppNavigation({ isShown, children }: AppNavigationProps) {
  const styles = useStyles();
  const { area: currentArea, page: currentPage } = useCurrentPlace();
  const isPhone = useScreenSizeName() === 'phone';
  const isSidebarShown = isShown && !isPhone;
  const { isBottomBarShown: isBarUncovered, reportScroll } = useBottomBarVisibility();
  const isBottomBarShown = isShown && isPhone && currentPage !== null && isBarUncovered;

  return (
    <View style={[styles.frame, !isPhone && styles.row]}>
      {isSidebarShown && <Sidebar currentArea={currentArea} />}
      <View style={styles.content}>
        <PageScrollContext value={reportScroll}>{children}</PageScrollContext>
      </View>
      {isBottomBarShown && <BottomBar currentArea={currentArea} />}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  frame: { flex: 1, backgroundColor: colors.background },
  row: { flexDirection: 'row' },
  content: { flex: 1 },
}));
