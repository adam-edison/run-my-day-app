import { router, useLocalSearchParams } from 'expo-router';

import { goBackOr } from '../../../../navigation/go-back';
import { ScreenLayout } from '../../../../navigation/components/ScreenLayout.component';
import { RoutineRunScreen } from '../../../../routine-run/components/RoutineRunScreen.screen';
import { useRunPage } from '../../../../routine-run/hooks/use-routine-run.hook';
import { useLeaveMovedRun } from '../../../../routine-run/hooks/use-run-elsewhere.hook';

export default function RoutineRun() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isGoing } = useRunPage();
  useLeaveMovedRun();

  return (
    <ScreenLayout title="Run routine" hidesRunBar hidesBottomBar isOnPageColor={isGoing}>
      <RoutineRunScreen
        key={id}
        id={id}
        onLeave={() => router.dismissTo('/routines')}
        onMinimize={() => goBackOr('/routines')}
        onOpenSteps={() => router.push({ pathname: '/routines/[id]/run/steps', params: { id } })}
      />
    </ScreenLayout>
  );
}
