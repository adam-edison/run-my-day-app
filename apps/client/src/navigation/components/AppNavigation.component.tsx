import { View } from 'react-native';

import { TaskCaptureDialog } from '../../task/components/TaskCaptureDialog.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { BottomBarSpaceContext } from '../bottom-bar-space.context';
import { CaptureContext } from '../capture.context';
import { CapturedCountContext } from '../captured-count.context';
import { useBottomBarVisibility } from '../hooks/use-bottom-bar-visibility.hook';
import { useCapture } from '../hooks/use-capture.hook';
import { useCurrentPlace } from '../hooks/use-current-place.hook';
import type { AppNavigationProps } from '../navigation.domain';
import { PageScrollContext } from '../page-scroll.context';
import { BottomBar } from './BottomBar.component';
import { Sidebar } from './Sidebar.component';

export function AppNavigation({ isShown, isExpired = false, children }: AppNavigationProps) {
  const styles = useStyles();
  const { area: currentArea, page: currentPage } = useCurrentPlace();
  const isPhone = useScreenSizeName() === 'phone';
  const isSidebarShown = isShown && !isPhone;
  const isBarPage = isShown && isPhone && currentPage !== null;
  const { isBottomBarShown, barSpace, reportScroll, measureBar } =
    useBottomBarVisibility(isBarPage);
  const capture = useCapture(isShown, isPhone, isExpired);

  return (
    <CaptureContext value={capture.open}>
      <View style={[styles.frame, !isPhone && styles.row]}>
        {isSidebarShown && <Sidebar currentArea={currentArea} />}
        <View style={styles.content}>
          <CapturedCountContext value={capture.capturedCount}>
            <PageScrollContext value={reportScroll}>
              <BottomBarSpaceContext value={barSpace}>{children}</BottomBarSpaceContext>
            </PageScrollContext>
          </CapturedCountContext>
        </View>
        {isBottomBarShown && (
          <View style={styles.bottomBar} onLayout={measureBar}>
            <BottomBar currentArea={currentArea} />
          </View>
        )}
      </View>
      {capture.isOpen && <TaskCaptureDialog onClose={capture.close} onCaptured={capture.finish} />}
    </CaptureContext>
  );
}

const useStyles = themedStyles(colors => ({
  frame: { flex: 1, backgroundColor: colors.background },
  row: { flexDirection: 'row' },
  content: { flex: 1 },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.background,
  },
}));
