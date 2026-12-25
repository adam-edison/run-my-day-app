import { View } from 'react-native';

import { TaskCaptureDialog } from '../../task/components/TaskCaptureDialog.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { CaptureContext } from '../capture.context';
import { CapturedCountContext } from '../captured-count.context';
import { useCapture } from '../hooks/use-capture.hook';
import { useCurrentPlace } from '../hooks/use-current-place.hook';
import type { AppNavigationProps } from '../navigation.domain';
import { ViewValuesContext } from '../view-values.context';
import { BottomBar } from './BottomBar.component';
import { Sidebar } from './Sidebar.component';

export function AppNavigation({ isShown, isExpired = false, children }: AppNavigationProps) {
  const styles = useStyles();
  const { area: currentArea, hasBottomBar } = useCurrentPlace();
  const isPhone = useScreenSizeName() === 'phone';
  const isSidebarShown = isShown && !isPhone;
  const isBottomBarShown = isShown && isPhone && hasBottomBar;
  const capture = useCapture(isShown, isPhone, isExpired);

  return (
    <CaptureContext value={capture.open}>
      <View style={[styles.frame, !isPhone && styles.row]}>
        {isSidebarShown && <Sidebar currentArea={currentArea} />}
        <View style={styles.content}>
          <CapturedCountContext value={capture.capturedCount}>
            <ViewValuesContext value={capture.shareViewValues}>{children}</ViewValuesContext>
          </CapturedCountContext>
        </View>
        {isBottomBarShown && <BottomBar currentArea={currentArea} />}
      </View>
      {isShown && (
        <TaskCaptureDialog
          isOpen={capture.isOpen}
          viewValues={capture.viewValues}
          onClose={capture.close}
          onCaptured={capture.finish}
          onUnconfirmed={capture.refreshLists}
        />
      )}
    </CaptureContext>
  );
}

const useStyles = themedStyles(colors => ({
  frame: { flex: 1, backgroundColor: colors.background },
  row: { flexDirection: 'row' },
  content: { flex: 1, minHeight: 0 },
}));
