import { useState } from 'react';
import { View } from 'react-native';

import { TaskCaptureDialog } from '../../task/components/TaskCaptureDialog.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { AddLabelContext } from '../add-label.context';
import { BottomBarContext } from '../bottom-bar.context';
import { CaptureContext } from '../capture.context';
import { CapturedCountContext } from '../captured-count.context';
import { useCapture } from '../hooks/use-capture.hook';
import { useCurrentPlace } from '../hooks/use-current-place.hook';
import type { AppNavigationProps } from '../navigation.domain';
import { StepAdderContext } from '../step-adder.context';
import { ViewValuesContext } from '../view-values.context';
import { BottomBar } from './BottomBar.component';
import { Sidebar } from './Sidebar.component';

export function AppNavigation({ isShown, isExpired = false, children }: AppNavigationProps) {
  const styles = useStyles();
  const { area: currentArea } = useCurrentPlace();
  const [isBottomBarHidden, setIsBottomBarHidden] = useState(false);
  const isPhone = useScreenSizeName() === 'phone';
  const isSidebarShown = isShown && !isPhone;
  const isBottomBarShown = isShown && isPhone && !isBottomBarHidden;
  const capture = useCapture(isShown, isPhone, isExpired);

  return (
    <CaptureContext value={capture.open}>
      <AddLabelContext value={capture.stepAdder === null ? 'Quick capture a task' : 'Add'}>
        <View style={[styles.frame, !isPhone && styles.row]}>
          {isSidebarShown && <Sidebar currentArea={currentArea} />}
          <View style={styles.content}>
            <CapturedCountContext value={capture.capturedCount}>
              <BottomBarContext value={setIsBottomBarHidden}>
                <ViewValuesContext value={capture.shareViewValues}>
                  <StepAdderContext value={capture.shareStepAdder}>{children}</StepAdderContext>
                </ViewValuesContext>
              </BottomBarContext>
            </CapturedCountContext>
          </View>
          {isBottomBarShown && <BottomBar currentArea={currentArea} />}
        </View>
      </AddLabelContext>
      {isShown && (
        <TaskCaptureDialog
          isOpen={capture.isOpen}
          viewValues={capture.viewValues}
          stepAdder={capture.stepAdder}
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
