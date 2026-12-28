import { router, useLocalSearchParams } from 'expo-router';

import { ScreenLayout } from '../../../../navigation/components/ScreenLayout.component';
import { RunStepsScreen } from '../../../../routine-run/components/RunStepsScreen.screen';
import { useLeaveMovedRun } from '../../../../routine-run/hooks/use-run-elsewhere.hook';

export default function RoutineRunSteps() {
  const { id } = useLocalSearchParams<{ id: string }>();
  useLeaveMovedRun();

  return (
    <ScreenLayout title="Steps" hasList hidesRunBar hidesBottomBar>
      <RunStepsScreen
        runPath={{ pathname: '/routines/[id]/run', params: { id } }}
        onLeave={() => router.dismissTo('/routines')}
      />
    </ScreenLayout>
  );
}
