import type { TaskViewLimit } from '@run-my-day/core/task-view';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { AddedItemContext } from '../added-item.context';
import { AreaMemoryContext } from '../area-memory.context';
import { BottomBarContext } from '../bottom-bar.context';
import { CaptureContext } from '../capture.context';
import { CapturedCountContext } from '../captured-count.context';
import { useCapture } from '../hooks/use-capture.hook';
import { useAreaPages } from '../hooks/use-area-pages.hook';
import { LeaveGuardsContext } from '../leave-guards.context';
import type { AppNavigationProps } from '../navigation.domain';
import { ShownAreaContext } from '../shown-area.context';
import { HasStepAdderContext, StepAdderContext } from '../step-adder.context';
import { ViewLimitContext } from '../view-limit.context';
import { ViewValuesContext } from '../view-values.context';
import { BottomBar } from './BottomBar.component';
import { CaptureDialog } from './CaptureDialog.component';
import { Sidebar } from './Sidebar.component';

export function AppNavigation({ isShown, isExpired = false, children }: AppNavigationProps) {
  const styles = useStyles();
  const areaPages = useAreaPages();
  const areaLinks = { shownArea: areaPages.shownArea, onPressArea: areaPages.showArea };
  const [isBottomBarHidden, setIsBottomBarHidden] = useState(false);
  const isPhone = useScreenSizeName() === 'phone';
  const isSidebarShown = isShown && !isPhone;
  const isBottomBarShown = isShown && isPhone && !isBottomBarHidden;
  const capture = useCapture({
    isShown,
    isPhone,
    isExpired,
    shownArea: areaPages.shownArea,
  });
  const [limit, setLimit] = useState<TaskViewLimit | null>(null);
  const viewLimit = useMemo(() => ({ limit, share: setLimit }), [limit]);

  return (
    <CaptureContext value={capture.open}>
      <HasStepAdderContext value={capture.stepAdder !== null}>
        <View style={[styles.frame, !isPhone && styles.row]}>
          {isSidebarShown && <Sidebar {...areaLinks} />}
          <View style={styles.content}>
            <CapturedCountContext value={capture.capturedCount}>
              <AddedItemContext value={capture.revealedItem}>
                <BottomBarContext value={setIsBottomBarHidden}>
                  <ViewLimitContext value={viewLimit}>
                    <ViewValuesContext value={capture.shareViewValues}>
                      <StepAdderContext value={capture.shareStepAdder}>
                        <ShownAreaContext value={areaPages.shownArea}>
                          <AreaMemoryContext value={areaPages.memory}>
                            <LeaveGuardsContext value={areaPages.addLeaveGuard}>
                              {children}
                            </LeaveGuardsContext>
                          </AreaMemoryContext>
                        </ShownAreaContext>
                      </StepAdderContext>
                    </ViewValuesContext>
                  </ViewLimitContext>
                </BottomBarContext>
              </AddedItemContext>
            </CapturedCountContext>
          </View>
          {isBottomBarShown && <BottomBar {...areaLinks} />}
        </View>
      </HasStepAdderContext>
      {isShown && (
        <CaptureDialog
          isOpen={capture.isOpen}
          chosenKind={capture.chosenKind}
          viewValues={capture.viewValues}
          onChooseKind={capture.chooseKind}
          stepAdder={capture.stepAdder}
          onClose={capture.close}
          onCaptured={capture.finish}
          onStepAdded={capture.forgetAdded}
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
