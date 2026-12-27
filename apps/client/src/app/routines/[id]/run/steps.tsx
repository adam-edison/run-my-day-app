import { router, useLocalSearchParams } from 'expo-router';

import { ScreenLayout } from '../../../../navigation/components/ScreenLayout.component';
import { RunStepsScreen } from '../../../../routine-run/components/RunStepsScreen.screen';

export default function RoutineRunSteps() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Steps" hasList hidesRunBar hidesBottomBar>
      <RunStepsScreen
        runPath={{ pathname: '/routines/[id]/run', params: { id } }}
        onLeave={() => router.dismissTo('/routines')}
      />
    </ScreenLayout>
  );
}
