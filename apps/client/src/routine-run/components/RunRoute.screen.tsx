import { router } from 'expo-router';

import { useGoBack } from '../../navigation/hooks/use-go-back.hook';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';
import { useRunPage } from '../hooks/use-routine-run.hook';
import { useLeaveMovedRun } from '../hooks/use-run-elsewhere.hook';
import type { RunSourceProps } from '../routine-run.domain';
import { toRunStepsPath, toStartPath } from '../run-paths';
import { RoutineRunScreen } from './RoutineRunScreen.screen';

export function RunRoute({ source }: RunSourceProps) {
  const goBack = useGoBack();
  const { isGoing } = useRunPage();
  const startPath = toStartPath(source);
  const stepsPath = toRunStepsPath(source);
  useLeaveMovedRun(source);

  return (
    <ScreenLayout title={`Run ${source.type}`} hidesRunBar hidesBottomBar isOnPageColor={isGoing}>
      <RoutineRunScreen
        key={source.id}
        source={source}
        onMinimize={() => goBack(startPath)}
        onOpenSteps={() => router.push(stepsPath)}
      />
    </ScreenLayout>
  );
}
