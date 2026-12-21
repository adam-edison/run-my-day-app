import { router, useLocalSearchParams } from 'expo-router';

import { ScreenLayout } from '../../../navigation/components/ScreenLayout.component';
import { RoutineRunScreen } from '../../../routine-run/components/RoutineRunScreen.screen';

export default function RoutineRun() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Run routine" isWide>
      <RoutineRunScreen key={id} id={id} onLeave={returnToRoutineList} />
    </ScreenLayout>
  );
}

function returnToRoutineList() {
  router.dismissTo('/routines');
}
